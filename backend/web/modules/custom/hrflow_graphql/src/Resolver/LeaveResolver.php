<?php

declare(strict_types=1);

namespace Drupal\hrflow_graphql\Resolver;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\hrflow_approval\ApprovalService;
use Drupal\hrflow_core\Exception\HrflowException;
use Drupal\hrflow_employee\HrAccess;
use Drupal\hrflow_graphql\ResolveContext;
use Drupal\hrflow_leave\BusinessDayCalculator;
use Drupal\hrflow_leave\Entity\LeaveBalance;
use Drupal\hrflow_leave\Entity\LeaveRequest;
use Drupal\hrflow_leave\LeaveService;

/**
 * Leave requests, balances, calendar and holidays.
 */
final class LeaveResolver extends ResolverBase {

  public function __construct(
    EntityTypeManagerInterface $entityTypeManager,
    HrAccess $hrAccess,
    private readonly LeaveService $leaveService,
    private readonly ApprovalService $approvalService,
    private readonly BusinessDayCalculator $calculator,
  ) {
    parent::__construct($entityTypeManager, $hrAccess);
  }

  /**
   * {@inheritdoc}
   */
  public function resolvers(): array {
    return [
      'Query' => [
        'leaveRequests' => $this->leaveRequests(...),
        'leaveBalance' => function ($s, array $a, ResolveContext $c) {
          $employee = $this->targetEmployee($c, $a['employeeId'] ?? NULL);
          $own = $this->hrAccess->employeeIdFor($c->account) === (int) $employee->id();
          if (!$own && !$c->account->hasPermission('manage leave') && !$this->hrAccess->isManagerOf($c->account, (int) $employee->id())) {
            throw HrflowException::notFound('Employee');
          }
          return array_values($this->leaveService->balancesFor((int) $employee->id(), (int) ($a['year'] ?? date('Y'))));
        },
        'teamCalendar' => function ($s, array $a, ResolveContext $c) {
          $query = $this->query('hr_leave_request')
            ->condition('status', ['approved', 'pending'], 'IN')
            ->condition('start_date', $a['to'], '<=')
            ->condition('end_date', $a['from'], '>=')
            ->sort('start_date')
            ->range(0, 500);
          $this->scopeToVisible($query, 'employee', $c);
          return array_values($this->entityTypeManager->getStorage('hr_leave_request')->loadMultiple($query->execute()));
        },
        'holidays' => function ($s, array $a) {
          $year = (string) ($a['year'] ?? '');
          $rows = [];
          foreach ($this->calculator->holidays() as $date => $name) {
            if ($year === '' || str_starts_with($date, $year)) {
              $rows[] = ['date' => $date, 'name' => $name];
            }
          }
          return $rows;
        },
      ],
      'Mutation' => [
        'createLeaveRequest' => function ($s, array $a, ResolveContext $c) {
          $input = $a['input'];
          $employee = $this->targetEmployee($c, $input['employeeId'] ?? NULL);
          $request = $this->leaveService->submit($employee, self::enumIn($input['leaveType']), $input['startDate'], $input['endDate'], (string) ($input['reason'] ?? ''));
          return [
            'id' => (string) $request->id(),
            'status' => 'PENDING',
            'message' => sprintf('Leave request submitted successfully (%s working day(s)).', (float) $request->get('days')->value),
            'leaveRequest' => $request,
          ];
        },
        'cancelLeaveRequest' => fn($s, array $a, ResolveContext $c) => $this->leaveService->cancel($this->loadAccessible('hr_leave_request', $a['id'], $c, 'Leave request')),
        'approveLeaveRequest' => fn($s, array $a, ResolveContext $c) => $this->decide($a, TRUE, $c),
        'rejectLeaveRequest' => fn($s, array $a, ResolveContext $c) => $this->decide($a, FALSE, $c),
      ],
      'LeaveRequest' => [
        'days' => fn(LeaveRequest $r) => (float) $r->get('days')->value,
        'decidedAt' => fn(LeaveRequest $r) => self::iso($r->get('decided')->value),
        'createdAt' => fn(LeaveRequest $r) => self::iso($r->get('created')->value),
        'approval' => fn(LeaveRequest $r, array $a, ResolveContext $c) => $this->approvalFor($r, $c),
        'canCancel' => function (LeaveRequest $r, array $a, ResolveContext $c) {
          $own = $this->hrAccess->employeeIdFor($c->account) === (int) $r->get('employee')->target_id;
          $status = $r->get('status')->value;
          return ($own || $c->account->hasPermission('manage leave'))
            && ($status === 'pending' || ($status === 'approved' && $r->get('start_date')->value > date('Y-m-d')));
        },
        'canDecide' => function (LeaveRequest $r, array $a, ResolveContext $c) {
          $approval = $this->approvalService->findPendingFor('hr_leave_request', (int) $r->id());
          return $approval !== NULL && $this->approvalService->canDecide($approval, $c->account);
        },
      ],
      'LeaveBalance' => [
        'year' => fn(LeaveBalance $b) => (int) $b->get('year')->value,
        'entitled' => fn(LeaveBalance $b) => (float) $b->get('entitled')->value,
        'used' => fn(LeaveBalance $b) => (float) $b->get('used')->value,
        'pending' => fn(LeaveBalance $b) => (float) $b->get('pending')->value,
        'available' => fn(LeaveBalance $b) => $b->available(),
      ],
    ];
  }

  /**
   * Query.leaveRequests with MINE / TEAM / ALL scopes.
   */
  private function leaveRequests($source, array $args, ResolveContext $context): array {
    $filter = $args['filter'] ?? [];
    $query = $this->query('hr_leave_request')->sort('start_date', 'DESC')->sort('id', 'DESC');
    $me = $this->hrAccess->employeeIdFor($context->account);
    switch ($filter['scope'] ?? 'MINE') {
      case 'ALL':
        $this->requirePermission($context, 'manage leave');
        break;

      case 'TEAM':
        if ($context->account->hasPermission('manage leave')) {
          break;
        }
        $reports = $me ? $this->hrAccess->reportIds($me) : [];
        $query->condition('employee', $reports ?: [0], 'IN');
        break;

      default:
        $query->condition('employee', $me ?: 0);
    }
    if (!empty($filter['employeeId'])) {
      $employeeId = (int) $filter['employeeId'];
      if (!$context->account->hasPermission('manage leave') && $employeeId !== $me && !$this->hrAccess->isManagerOf($context->account, $employeeId)) {
        throw HrflowException::notFound('Employee');
      }
      $query->condition('employee', $employeeId);
    }
    if (!empty($filter['status'])) {
      $query->condition('status', self::enumIn($filter['status']));
    }
    if (!empty($filter['from'])) {
      $query->condition('end_date', $filter['from'], '>=');
    }
    if (!empty($filter['to'])) {
      $query->condition('start_date', $filter['to'], '<=');
    }
    return $this->page('hr_leave_request', $query, $args);
  }

  /**
   * Approve/reject a leave request through its approval workflow.
   */
  private function decide(array $args, bool $approve, ResolveContext $context): LeaveRequest {
    $request = $this->loadAccessible('hr_leave_request', $args['id'], $context, 'Leave request');
    $approval = $this->approvalService->findPendingFor('hr_leave_request', (int) $request->id());
    if (!$approval) {
      throw new HrflowException('This leave request is not awaiting approval.', HrflowException::CONFLICT);
    }
    $this->approvalService->decide((int) $approval->id(), $approve, (string) ($args['comment'] ?? ''), $context->account);
    $storage = $this->entityTypeManager->getStorage('hr_leave_request');
    $storage->resetCache([$request->id()]);
    return $storage->load($request->id());
  }

  /**
   * Latest approval for a leave request, if visible.
   */
  private function approvalFor(LeaveRequest $request, ResolveContext $context) {
    $approval = $this->approvalService->findLatestFor('hr_leave_request', (int) $request->id());
    return $approval && $approval->access('view', $context->account) ? $approval : NULL;
  }

}
