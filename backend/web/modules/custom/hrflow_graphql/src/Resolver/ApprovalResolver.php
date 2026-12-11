<?php

declare(strict_types=1);

namespace Drupal\hrflow_graphql\Resolver;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\hrflow_approval\ApprovalService;
use Drupal\hrflow_approval\Entity\ApprovalRequest;
use Drupal\hrflow_employee\HrAccess;
use Drupal\hrflow_graphql\ResolveContext;

/**
 * Approval inbox and decisions.
 */
final class ApprovalResolver extends ResolverBase {

  public function __construct(
    EntityTypeManagerInterface $entityTypeManager,
    HrAccess $hrAccess,
    private readonly ApprovalService $approvalService,
  ) {
    parent::__construct($entityTypeManager, $hrAccess);
  }

  /**
   * {@inheritdoc}
   */
  public function resolvers(): array {
    return [
      'Query' => [
        'approvalInbox' => $this->inbox(...),
        'approval' => fn($s, array $a, ResolveContext $c) => $this->loadAccessible('hr_approval', $a['id'], $c, 'Approval request'),
      ],
      'Mutation' => [
        'approveRequest' => fn($s, array $a, ResolveContext $c) => $this->approvalService->decide((int) $a['id'], TRUE, (string) ($a['comment'] ?? ''), $c->account),
        'rejectRequest' => fn($s, array $a, ResolveContext $c) => $this->approvalService->decide((int) $a['id'], FALSE, (string) $a['comment'], $c->account),
        'delegateApproval' => fn($s, array $a) => $this->approvalService->delegate((int) $a['id'], (int) $a['employeeId']),
      ],
      'ApprovalRequest' => [
        'currentLevel' => fn(ApprovalRequest $r) => (int) $r->get('current_level')->value + 1,
        'totalLevels' => fn(ApprovalRequest $r) => count($r->getLevels()),
        'levels' => fn(ApprovalRequest $r) => $r->getLevels(),
        'targetId' => fn(ApprovalRequest $r) => (string) $r->get('target_id')->value,
        'history' => fn(ApprovalRequest $r) => $r->json('history'),
        'createdAt' => fn(ApprovalRequest $r) => self::iso($r->get('created')->value),
        'decidedAt' => fn(ApprovalRequest $r) => self::iso($r->get('decided')->value),
        'canDecide' => fn(ApprovalRequest $r, array $a, ResolveContext $c) => $this->approvalService->canDecide($r, $c->account),
      ],
    ];
  }

  /**
   * Query.approvalInbox.
   *
   * INBOX: assigned to me, or to the HR queue if I process HR approvals.
   * MY_REQUESTS: requests about me or submitted by me.
   * ALL: everything (view all approvals).
   */
  private function inbox($source, array $args, ResolveContext $context): array {
    $query = $this->query('hr_approval')->sort('created', 'DESC')->sort('id', 'DESC');
    $me = $this->hrAccess->employeeIdFor($context->account);
    switch ($args['box'] ?? 'INBOX') {
      case 'ALL':
        $this->requirePermission($context, 'view all approvals', 'administer hrflow');
        break;

      case 'MY_REQUESTS':
        $or = $query->orConditionGroup()->condition('requester_uid', $context->account->id());
        if ($me) {
          $or->condition('requester', $me);
        }
        $query->condition($or);
        break;

      default:
        $or = $query->orConditionGroup()->condition('approver', $me ?: 0);
        if ($context->account->hasPermission('process hr approvals')) {
          $or->condition($query->andConditionGroup()->condition('approver_role', 'hr')->notExists('approver'));
        }
        $query->condition($or);
        // The inbox only shows work waiting for a decision by default.
        $args['status'] ??= 'PENDING';
    }
    if (!empty($args['status'])) {
      $query->condition('status', self::enumIn($args['status']));
    }
    return $this->page('hr_approval', $query, $args);
  }

}
