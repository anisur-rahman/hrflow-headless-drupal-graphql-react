<?php

declare(strict_types=1);

namespace Drupal\hrflow_approval;

use Drupal\Component\Datetime\TimeInterface;
use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Database\Connection;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Session\AccountInterface;
use Drupal\Core\Session\AccountProxyInterface;
use Drupal\hrflow_approval\Entity\ApprovalRequest;
use Drupal\hrflow_approval\Event\ApprovalDecidedEvent;
use Drupal\hrflow_core\AuditLogger;
use Drupal\hrflow_core\Exception\HrflowException;
use Drupal\hrflow_core\Exception\ValidationException;
use Drupal\hrflow_core\Notifier;
use Drupal\hrflow_employee\Entity\Employee;
use Drupal\hrflow_employee\HrAccess;
use Drupal\user\Entity\User;
use Symfony\Component\EventDispatcher\EventDispatcherInterface;

/**
 * Approval workflow engine.
 *
 * State machine: pending -> (approved | rejected | cancelled). A pending
 * request moves through its configured levels; each level is assigned to a
 * concrete approver (the requester's manager) or to the HR queue.
 */
class ApprovalService {

  public function __construct(
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly Connection $database,
    private readonly AccountProxyInterface $currentUser,
    private readonly HrAccess $hrAccess,
    private readonly Notifier $notifier,
    private readonly AuditLogger $auditLogger,
    private readonly EventDispatcherInterface $eventDispatcher,
    private readonly ConfigFactoryInterface $configFactory,
    private readonly TimeInterface $time,
  ) {}

  /**
   * Starts an approval workflow.
   *
   * @param string $type
   *   One of ApprovalRequest::TYPES.
   * @param string $targetType
   *   Target entity type id.
   * @param int $targetId
   *   Target entity id.
   * @param \Drupal\hrflow_employee\Entity\Employee|null $requester
   *   Employee the request is about / submitted by.
   * @param string[] $levels
   *   Ordered approver roles: "manager" or "hr".
   * @param string $title
   *   Title shown in the approval inbox.
   * @param string $summary
   *   Optional details.
   */
  public function start(string $type, string $targetType, int $targetId, ?Employee $requester, array $levels, string $title, string $summary = ''): ApprovalRequest {
    /** @var \Drupal\hrflow_approval\Entity\ApprovalRequest $approval */
    $approval = $this->entityTypeManager->getStorage('hr_approval')->create([
      'type' => $type,
      'title' => $title,
      'summary' => $summary,
      'target_type' => $targetType,
      'target_id' => $targetId,
      'requester' => $requester?->id(),
      'requester_uid' => $this->currentUser->id(),
      'current_level' => 0,
    ]);
    $approval->setJson('levels', array_values($levels));
    $this->appendHistory($approval, 'submitted', '');
    $this->assignLevel($approval, 0);
    $approval->save();
    $this->notifyApprovers($approval);
    return $approval;
  }

  /**
   * Finds the pending approval for a target entity.
   */
  public function findPendingFor(string $targetType, int $targetId): ?ApprovalRequest {
    $ids = $this->entityTypeManager->getStorage('hr_approval')->getQuery()
      ->accessCheck(FALSE)
      ->condition('target_type', $targetType)
      ->condition('target_id', $targetId)
      ->condition('status', 'pending')
      ->range(0, 1)
      ->execute();
    return $ids ? $this->entityTypeManager->getStorage('hr_approval')->load(reset($ids)) : NULL;
  }

  /**
   * Finds the most recent approval for a target entity.
   */
  public function findLatestFor(string $targetType, int $targetId): ?ApprovalRequest {
    $ids = $this->entityTypeManager->getStorage('hr_approval')->getQuery()
      ->accessCheck(FALSE)
      ->condition('target_type', $targetType)
      ->condition('target_id', $targetId)
      ->sort('id', 'DESC')
      ->range(0, 1)
      ->execute();
    return $ids ? $this->entityTypeManager->getStorage('hr_approval')->load(reset($ids)) : NULL;
  }

  /**
   * Whether an account may decide the current level of an approval.
   */
  public function canDecide(ApprovalRequest $approval, AccountInterface $account): bool {
    if (!$approval->isPending()) {
      return FALSE;
    }
    $me = $this->hrAccess->employeeIdFor($account);
    // Separation of duties: nobody approves their own request.
    if ($me !== NULL && $me === $approval->targetId('requester')) {
      return FALSE;
    }
    if ((int) $approval->get('requester_uid')->target_id === (int) $account->id() && $account->id() > 1) {
      return FALSE;
    }
    if ($account->hasPermission('administer hrflow')) {
      return TRUE;
    }
    $approver = $approval->targetId('approver');
    if ($approver !== NULL) {
      return $me === $approver;
    }
    return $approval->get('approver_role')->value === 'hr' && $account->hasPermission('process hr approvals');
  }

  /**
   * Approves or rejects the current level.
   */
  public function decide(int $approvalId, bool $approve, string $comment, ?AccountInterface $account = NULL): ApprovalRequest {
    $account ??= $this->currentUser;
    $comment = trim($comment);
    if (!$approve && $comment === '') {
      throw new ValidationException(['comment' => 'A comment is required when rejecting a request.']);
    }
    $transaction = $this->database->startTransaction();
    try {
      // Row lock prevents two approvers deciding the same request at once.
      $this->database->query('SELECT id FROM {hr_approval} WHERE id = :id FOR UPDATE', [':id' => $approvalId]);
      $storage = $this->entityTypeManager->getStorage('hr_approval');
      $storage->resetCache([$approvalId]);
      /** @var \Drupal\hrflow_approval\Entity\ApprovalRequest|null $approval */
      $approval = $storage->load($approvalId);
      if (!$approval) {
        throw HrflowException::notFound('Approval request');
      }
      if (!$approval->isPending()) {
        throw new HrflowException('This request has already been decided.', HrflowException::CONFLICT);
      }
      if (!$this->canDecide($approval, $account)) {
        throw HrflowException::forbidden('You are not the approver for this request.');
      }
      $deciderId = $this->hrAccess->employeeIdFor($account);
      $level = (int) $approval->get('current_level')->value;
      $levels = $approval->getLevels();
      $this->appendHistory($approval, $approve ? 'approved' : 'rejected', $comment, $account);

      $final = !$approve || $level + 1 >= count($levels);
      if ($final) {
        $approval->set('status', $approve ? 'approved' : 'rejected');
        $approval->set('decided', $this->time->getRequestTime());
        $approval->save();
        $this->eventDispatcher->dispatch(new ApprovalDecidedEvent($approval, $approve, $comment, $deciderId), ApprovalDecidedEvent::NAME);
        $this->notifyRequester($approval, $approve ? 'approved' : 'rejected', $comment);
      }
      else {
        $this->assignLevel($approval, $level + 1);
        $approval->save();
        $this->notifyApprovers($approval);
      }
      $this->auditLogger->log('approval.' . ($approve ? 'approved' : 'rejected'), $approval, sprintf('%s level %d of "%s"', $approve ? 'Approved' : 'Rejected', $level + 1, $approval->label()));
      return $approval;
    }
    catch (\Throwable $e) {
      $transaction->rollBack();
      throw $e;
    }
  }

  /**
   * Delegates the current step to another employee.
   */
  public function delegate(int $approvalId, int $delegateEmployeeId): ApprovalRequest {
    $approval = $this->entityTypeManager->getStorage('hr_approval')->load($approvalId);
    if (!$approval || !$this->canDecide($approval, $this->currentUser)) {
      throw HrflowException::forbidden('Only the current approver can delegate this request.');
    }
    $delegate = $this->entityTypeManager->getStorage('hr_employee')->load($delegateEmployeeId);
    if (!$delegate || $delegate->get('status')->value === 'inactive' || !$delegate->get('user_id')->target_id) {
      throw new ValidationException(['delegateEmployeeId' => 'Choose an active employee with a user account.']);
    }
    if ($delegateEmployeeId === $approval->targetId('requester')) {
      throw new ValidationException(['delegateEmployeeId' => 'A request cannot be delegated to its requester.']);
    }
    $approval->set('approver', $delegateEmployeeId);
    $approval->set('approver_role', 'delegate');
    $approval->set('assigned', $this->time->getRequestTime());
    $this->appendHistory($approval, 'delegated', 'Delegated to ' . $delegate->label());
    $approval->save();
    $this->notifyApprovers($approval);
    $this->auditLogger->log('approval.delegated', $approval, 'Delegated approval to ' . $delegate->label());
    return $approval;
  }

  /**
   * Cancels a pending approval (e.g. the leave request was withdrawn).
   */
  public function cancel(ApprovalRequest $approval, string $reason = 'Withdrawn by requester'): void {
    if (!$approval->isPending()) {
      return;
    }
    $approval->set('status', 'cancelled');
    $approval->set('decided', $this->time->getRequestTime());
    $this->appendHistory($approval, 'cancelled', $reason);
    $approval->save();
  }

  /**
   * Escalates requests that have waited longer than the configured SLA.
   *
   * @return int
   *   Number of escalated requests.
   */
  public function escalateOverdue(): int {
    $days = (int) ($this->configFactory->get('hrflow_core.settings')->get('escalation_days') ?: 3);
    $cutoff = $this->time->getRequestTime() - $days * 86400;
    $storage = $this->entityTypeManager->getStorage('hr_approval');
    $ids = $storage->getQuery()
      ->accessCheck(FALSE)
      ->condition('status', 'pending')
      ->condition('approver', NULL, 'IS NOT NULL')
      ->condition('assigned', $cutoff, '<')
      ->range(0, 100)
      ->execute();
    $count = 0;
    /** @var \Drupal\hrflow_approval\Entity\ApprovalRequest $approval */
    foreach ($storage->loadMultiple($ids) as $approval) {
      $current = $approval->get('approver')->entity;
      $next = $current?->get('manager')->entity;
      if ($next && $next->id() != $approval->targetId('requester')) {
        $approval->set('approver', $next->id());
        $approval->set('approver_role', 'manager');
      }
      else {
        $approval->set('approver', NULL);
        $approval->set('approver_role', 'hr');
      }
      $approval->set('assigned', $this->time->getRequestTime());
      $this->appendHistory($approval, 'escalated', sprintf('No decision within %d days', $days), User::getAnonymousUser());
      $approval->save();
      $this->notifyApprovers($approval);
      $count++;
    }
    return $count;
  }

  /**
   * Assigns the approver for a level.
   */
  private function assignLevel(ApprovalRequest $approval, int $level): void {
    $role = $approval->getLevels()[$level] ?? 'hr';
    $approval->set('current_level', $level);
    $approval->set('assigned', $this->time->getRequestTime());
    $managerId = NULL;
    if ($role === 'manager') {
      $requester = $approval->get('requester')->entity;
      $managerId = $requester?->get('manager')->target_id;
    }
    // Fall back to the HR queue when the requester has no manager.
    $approval->set('approver', $managerId ?: NULL);
    $approval->set('approver_role', $managerId ? 'manager' : 'hr');
  }

  /**
   * Appends an entry to the approval history.
   */
  private function appendHistory(ApprovalRequest $approval, string $action, string $comment, ?AccountInterface $account = NULL): void {
    $account ??= $this->currentUser;
    $history = $approval->json('history');
    $employee = $this->hrAccess->employeeFor($account);
    $history[] = [
      'action' => $action,
      'level' => (int) $approval->get('current_level')->value + 1,
      'actor' => $employee?->label() ?? ($account->isAnonymous() ? 'System' : $account->getDisplayName()),
      'comment' => mb_substr($comment, 0, 1000),
      'at' => date('c', $this->time->getRequestTime()),
    ];
    $approval->setJson('history', $history);
  }

  /**
   * Notifies whoever must act on the current level.
   */
  private function notifyApprovers(ApprovalRequest $approval): void {
    $message = 'Approval needed: ' . $approval->label();
    $approver = $approval->get('approver')->entity;
    if ($approver) {
      $this->notifier->notify((int) $approver->get('user_id')->target_id, $message, '/approvals', 'approval');
      return;
    }
    $roles = array_keys(array_filter(
      $this->entityTypeManager->getStorage('user_role')->loadMultiple(),
      fn($role) => $role->hasPermission('process hr approvals'),
    ));
    if (!$roles) {
      return;
    }
    $uids = $this->entityTypeManager->getStorage('user')->getQuery()
      ->accessCheck(FALSE)
      ->condition('status', 1)
      ->condition('roles', $roles, 'IN')
      ->range(0, 25)
      ->execute();
    foreach ($uids as $uid) {
      $this->notifier->notify((int) $uid, $message, '/approvals', 'approval');
    }
  }

  /**
   * Notifies the requester about the final decision.
   */
  private function notifyRequester(ApprovalRequest $approval, string $decision, string $comment): void {
    $uid = (int) $approval->get('requester_uid')->target_id;
    $employeeUid = (int) ($approval->get('requester')->entity?->get('user_id')->target_id ?? 0);
    $message = sprintf('%s was %s%s', $approval->label(), $decision, $comment !== '' ? ': ' . $comment : '');
    foreach (array_unique(array_filter([$uid, $employeeUid])) as $recipient) {
      $this->notifier->notify($recipient, $message, '/approvals', $decision === 'approved' ? 'success' : 'warning');
    }
  }

}
