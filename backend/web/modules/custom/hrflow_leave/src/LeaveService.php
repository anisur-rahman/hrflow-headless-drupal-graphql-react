<?php

declare(strict_types=1);

namespace Drupal\hrflow_leave;

use Drupal\Component\Datetime\TimeInterface;
use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Database\Connection;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Session\AccountProxyInterface;
use Drupal\hrflow_approval\ApprovalService;
use Drupal\hrflow_core\AuditLogger;
use Drupal\hrflow_core\Exception\HrflowException;
use Drupal\hrflow_core\Exception\ValidationException;
use Drupal\hrflow_employee\Entity\Employee;
use Drupal\hrflow_employee\HrAccess;
use Drupal\hrflow_leave\Entity\LeaveBalance;
use Drupal\hrflow_leave\Entity\LeaveRequest;

/**
 * Leave business rules.
 *
 * Balance changes always happen inside a database transaction with the
 * balance row locked (SELECT ... FOR UPDATE), so concurrent submissions or
 * approvals cannot over-draw a balance.
 */
class LeaveService {

  /**
   * Leave types that consume a balance.
   */
  public const BALANCE_TYPES = ['annual', 'sick', 'personal'];

  /**
   * Requests longer than this need a second (HR) approval.
   */
  public const HR_APPROVAL_THRESHOLD_DAYS = 10;

  public function __construct(
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly Connection $database,
    private readonly AccountProxyInterface $currentUser,
    private readonly HrAccess $hrAccess,
    private readonly ApprovalService $approvalService,
    private readonly BusinessDayCalculator $calculator,
    private readonly ConfigFactoryInterface $configFactory,
    private readonly AuditLogger $auditLogger,
    private readonly TimeInterface $time,
  ) {}

  /**
   * Submits a leave request for an employee.
   */
  public function submit(Employee $employee, string $type, string $start, string $end, string $reason): LeaveRequest {
    $own = $this->hrAccess->employeeIdFor($this->currentUser) === (int) $employee->id();
    if (!$own && !$this->currentUser->hasPermission('manage leave')) {
      throw HrflowException::forbidden('You can only request leave for yourself.');
    }
    if ($employee->get('status')->value === 'inactive') {
      throw new HrflowException('Inactive employees cannot request leave.', HrflowException::CONFLICT);
    }
    $days = $this->validateDates($type, $start, $end);
    $this->assertNoOverlap((int) $employee->id(), $start, $end);

    $transaction = $this->database->startTransaction();
    try {
      if (in_array($type, self::BALANCE_TYPES, TRUE)) {
        if (substr($start, 0, 4) !== substr($end, 0, 4)) {
          throw new ValidationException(['endDate' => 'Split requests that cross a calendar year into two requests.']);
        }
        $balance = $this->lockBalance((int) $employee->id(), $type, (int) substr($start, 0, 4));
        if ($balance->available() < $days) {
          throw new ValidationException(['endDate' => sprintf('Insufficient balance: %.1f day(s) available, %d requested.', $balance->available(), $days)]);
        }
        $balance->set('pending', (float) $balance->get('pending')->value + $days);
        $balance->save();
      }
      /** @var \Drupal\hrflow_leave\Entity\LeaveRequest $request */
      $request = $this->entityTypeManager->getStorage('hr_leave_request')->create([
        'employee' => $employee->id(),
        'leave_type' => $type,
        'start_date' => $start,
        'end_date' => $end,
        'days' => $days,
        'reason' => mb_substr(trim($reason), 0, 500),
        'status' => 'pending',
      ]);
      ValidationException::assertValid($request->validate());
      $request->save();
      $levels = $days > self::HR_APPROVAL_THRESHOLD_DAYS ? ['manager', 'hr'] : ['manager'];
      $this->approvalService->start('leave', 'hr_leave_request', (int) $request->id(), $employee, $levels, $request->label(), sprintf('%d working day(s). %s', $days, $request->get('reason')->value));
      $this->auditLogger->log('leave.submitted', $request, 'Submitted ' . $request->label());
      return $request;
    }
    catch (\Throwable $e) {
      $transaction->rollBack();
      throw $e;
    }
  }

  /**
   * Applies a final approval decision (called by the event subscriber).
   */
  public function applyDecision(LeaveRequest $request, bool $approved, string $comment, ?int $deciderEmployeeId): void {
    if ($request->get('status')->value !== 'pending') {
      throw new HrflowException('Leave request is no longer pending.', HrflowException::CONFLICT);
    }
    $type = $request->get('leave_type')->value;
    $days = (float) $request->get('days')->value;
    if (in_array($type, self::BALANCE_TYPES, TRUE)) {
      $balance = $this->lockBalance((int) $request->get('employee')->target_id, $type, (int) substr($request->get('start_date')->value, 0, 4));
      $balance->set('pending', max(0, (float) $balance->get('pending')->value - $days));
      if ($approved) {
        $balance->set('used', (float) $balance->get('used')->value + $days);
      }
      $balance->save();
    }
    $request->set('status', $approved ? 'approved' : 'rejected');
    $request->set('decision_comment', mb_substr($comment, 0, 1000));
    $request->set('decided_by', $deciderEmployeeId);
    $request->set('decided', $this->time->getRequestTime());
    $request->save();
    $this->auditLogger->log('leave.' . ($approved ? 'approved' : 'rejected'), $request, ($approved ? 'Approved ' : 'Rejected ') . $request->label());
  }

  /**
   * Cancels a pending or future approved request and restores the balance.
   */
  public function cancel(LeaveRequest $request): LeaveRequest {
    $own = $this->hrAccess->employeeIdFor($this->currentUser) === (int) $request->get('employee')->target_id;
    if (!$own && !$this->currentUser->hasPermission('manage leave')) {
      throw HrflowException::forbidden();
    }
    $status = $request->get('status')->value;
    $today = date('Y-m-d', $this->time->getRequestTime());
    if ($status === 'approved' && $request->get('start_date')->value <= $today) {
      throw new HrflowException('Leave that has already started cannot be cancelled.', HrflowException::CONFLICT);
    }
    if (!in_array($status, ['pending', 'approved'], TRUE)) {
      throw new HrflowException('Only pending or approved requests can be cancelled.', HrflowException::CONFLICT);
    }
    $transaction = $this->database->startTransaction();
    try {
      $type = $request->get('leave_type')->value;
      $days = (float) $request->get('days')->value;
      if (in_array($type, self::BALANCE_TYPES, TRUE)) {
        $balance = $this->lockBalance((int) $request->get('employee')->target_id, $type, (int) substr($request->get('start_date')->value, 0, 4));
        $field = $status === 'pending' ? 'pending' : 'used';
        $balance->set($field, max(0, (float) $balance->get($field)->value - $days));
        $balance->save();
      }
      if ($approval = $this->approvalService->findPendingFor('hr_leave_request', (int) $request->id())) {
        $this->approvalService->cancel($approval);
      }
      $request->set('status', 'cancelled');
      $request->save();
      $this->auditLogger->log('leave.cancelled', $request, 'Cancelled ' . $request->label());
      return $request;
    }
    catch (\Throwable $e) {
      $transaction->rollBack();
      throw $e;
    }
  }

  /**
   * Returns (creating if needed) the balance for an employee/type/year.
   */
  public function getBalance(int $employeeId, string $type, int $year): LeaveBalance {
    $storage = $this->entityTypeManager->getStorage('hr_leave_balance');
    $ids = $storage->getQuery()
      ->accessCheck(FALSE)
      ->condition('employee', $employeeId)
      ->condition('leave_type', $type)
      ->condition('year', $year)
      ->range(0, 1)
      ->execute();
    if ($ids) {
      return $storage->load(reset($ids));
    }
    /** @var \Drupal\hrflow_leave\Entity\LeaveBalance $balance */
    $balance = $storage->create([
      'employee' => $employeeId,
      'leave_type' => $type,
      'year' => $year,
      'entitled' => $this->entitlement($employeeId, $type, $year),
      'used' => 0,
      'pending' => 0,
    ]);
    $balance->save();
    return $balance;
  }

  /**
   * All balance-tracked leave types for an employee and year.
   *
   * @return \Drupal\hrflow_leave\Entity\LeaveBalance[]
   *   Balances keyed by leave type.
   */
  public function balancesFor(int $employeeId, int $year): array {
    $balances = [];
    foreach (self::BALANCE_TYPES as $type) {
      $balances[$type] = $this->getBalance($employeeId, $type, $year);
    }
    return $balances;
  }

  /**
   * Accrual rules.
   *
   * - Annual leave: yearly entitlement, prorated by month for the hire year,
   *   plus carry-over of unused days from the previous year (capped).
   * - Sick and personal leave: flat yearly entitlement, prorated likewise.
   */
  public function entitlement(int $employeeId, string $type, int $year): float {
    $config = $this->configFactory->get('hrflow_core.settings');
    $base = (float) match ($type) {
      'annual' => $config->get('annual_leave_days'),
      'sick' => $config->get('sick_leave_days'),
      'personal' => $config->get('personal_leave_days'),
      default => 0,
    };
    $employee = $this->entityTypeManager->getStorage('hr_employee')->load($employeeId);
    $hire = $employee?->get('hire_date')->value;
    if ($hire && (int) substr($hire, 0, 4) === $year) {
      $monthsWorked = 13 - (int) substr($hire, 5, 2);
      $base = round($base * $monthsWorked / 12 * 2) / 2;
    }
    elseif ($hire && (int) substr($hire, 0, 4) > $year) {
      return 0;
    }
    if ($type === 'annual') {
      $previous = $this->entityTypeManager->getStorage('hr_leave_balance')->loadByProperties([
        'employee' => $employeeId,
        'leave_type' => 'annual',
        'year' => $year - 1,
      ]);
      if ($previous) {
        /** @var \Drupal\hrflow_leave\Entity\LeaveBalance $prev */
        $prev = reset($previous);
        $base += min(max(0, $prev->available()), (float) $config->get('carry_over_max_days'));
      }
    }
    return $base;
  }

  /**
   * Validates dates and returns the working day count.
   */
  public function validateDates(string $type, string $start, string $end): int {
    $errors = [];
    if (!isset(LeaveRequest::TYPES[$type])) {
      $errors['leaveType'] = 'Unknown leave type.';
    }
    foreach (['startDate' => $start, 'endDate' => $end] as $key => $date) {
      $parsed = \DateTimeImmutable::createFromFormat('!Y-m-d', $date);
      if (!$parsed || $parsed->format('Y-m-d') !== $date) {
        $errors[$key] = 'Use a valid date (YYYY-MM-DD).';
      }
    }
    ValidationException::throwIf($errors);
    if ($end < $start) {
      throw new ValidationException(['endDate' => 'End date must be on or after the start date.']);
    }
    $today = date('Y-m-d', $this->time->getRequestTime());
    $earliest = $type === 'sick'
      ? date('Y-m-d', strtotime($today . ' -30 days'))
      : $today;
    if ($start < $earliest && !$this->currentUser->hasPermission('manage leave')) {
      throw new ValidationException(['startDate' => $type === 'sick' ? 'Sick leave can be backdated by at most 30 days.' : 'Start date cannot be in the past.']);
    }
    if ($start > date('Y-m-d', strtotime($today . ' +1 year'))) {
      throw new ValidationException(['startDate' => 'Leave can be requested at most one year in advance.']);
    }
    $days = $this->calculator->count($start, $end);
    if ($days < 1) {
      throw new ValidationException(['endDate' => 'The selected period contains no working days.']);
    }
    return $days;
  }

  /**
   * Throws if the period overlaps a pending or approved request.
   */
  private function assertNoOverlap(int $employeeId, string $start, string $end): void {
    $count = $this->entityTypeManager->getStorage('hr_leave_request')->getQuery()
      ->accessCheck(FALSE)
      ->condition('employee', $employeeId)
      ->condition('status', ['pending', 'approved'], 'IN')
      ->condition('start_date', $end, '<=')
      ->condition('end_date', $start, '>=')
      ->count()
      ->execute();
    if ($count > 0) {
      throw new ValidationException(['startDate' => 'These dates overlap an existing pending or approved leave request.']);
    }
  }

  /**
   * Loads a balance with a row lock (must be called inside a transaction).
   */
  private function lockBalance(int $employeeId, string $type, int $year): LeaveBalance {
    $balance = $this->getBalance($employeeId, $type, $year);
    $this->database->query('SELECT id FROM {hr_leave_balance} WHERE id = :id FOR UPDATE', [':id' => $balance->id()]);
    $storage = $this->entityTypeManager->getStorage('hr_leave_balance');
    $storage->resetCache([$balance->id()]);
    return $storage->load($balance->id());
  }

}
