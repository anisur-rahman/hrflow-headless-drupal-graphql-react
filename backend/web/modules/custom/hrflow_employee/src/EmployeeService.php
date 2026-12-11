<?php

declare(strict_types=1);

namespace Drupal\hrflow_employee;

use Drupal\Core\Database\Connection;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Session\AccountProxyInterface;
use Drupal\hrflow_core\AuditLogger;
use Drupal\hrflow_core\Exception\HrflowException;
use Drupal\hrflow_core\Exception\ValidationException;
use Drupal\hrflow_employee\Entity\Employee;

/**
 * Write operations for employee records.
 */
class EmployeeService {

  /**
   * Fields an HR user may set through the API.
   */
  private const WRITABLE = [
    'first_name', 'last_name', 'email', 'phone', 'date_of_birth', 'gender',
    'hire_date', 'employment_type', 'status', 'department', 'position',
    'location', 'manager', 'salary',
  ];

  public function __construct(
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly AccountProxyInterface $currentUser,
    private readonly Connection $database,
    private readonly AuditLogger $auditLogger,
    private readonly HrAccess $hrAccess,
  ) {}

  /**
   * Creates an employee and assigns the next employee number.
   */
  public function create(array $values): Employee {
    $this->assertCanManage();
    $this->assertRequired($values, ['first_name', 'last_name', 'email', 'hire_date']);
    $transaction = $this->database->startTransaction();
    try {
      /** @var \Drupal\hrflow_employee\Entity\Employee $employee */
      $employee = $this->entityTypeManager->getStorage('hr_employee')->create([
        'employee_number' => $this->nextEmployeeNumber(),
      ]);
      $this->apply($employee, $values);
      ValidationException::assertValid($employee->validate());
      $employee->save();
      $this->auditLogger->log('employee.created', $employee, 'Created employee ' . $employee->get('employee_number')->value);
      return $employee;
    }
    catch (\Throwable $e) {
      $transaction->rollBack();
      throw $e;
    }
  }

  /**
   * Updates an employee; history entries are written by EmployeeHooks.
   */
  public function update(Employee $employee, array $values): Employee {
    $this->assertCanManage();
    $this->apply($employee, $values);
    ValidationException::assertValid($employee->validate());
    $employee->save();
    $this->hrAccess->reset();
    $changed = array_values(array_intersect(array_keys($values), self::WRITABLE));
    // Field names only: values such as salary must not leak into the log.
    $this->auditLogger->log('employee.updated', $employee, 'Updated employee ' . $employee->get('employee_number')->value, ['fields' => $changed]);
    return $employee;
  }

  /**
   * Deactivates (terminates) an employee.
   */
  public function deactivate(Employee $employee, string $terminationDate, string $reason): Employee {
    $this->assertCanManage();
    if ($employee->get('status')->value === 'inactive') {
      throw new HrflowException('Employee is already inactive.', HrflowException::CONFLICT);
    }
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $terminationDate)) {
      throw new ValidationException(['terminationDate' => 'Use the YYYY-MM-DD format.']);
    }
    if ($terminationDate < $employee->get('hire_date')->value) {
      throw new ValidationException(['terminationDate' => 'Termination date cannot be before the hire date.']);
    }
    $reports = $this->entityTypeManager->getStorage('hr_employee')->getQuery()
      ->accessCheck(FALSE)
      ->condition('manager', $employee->id())
      ->condition('status', 'inactive', '<>')
      ->count()
      ->execute();
    if ($reports > 0) {
      throw new HrflowException('Reassign this employee\'s direct reports before deactivating them.', HrflowException::CONFLICT);
    }
    $employee->set('status', 'inactive');
    $employee->set('termination_date', $terminationDate);
    $employee->save();
    if ($uid = $employee->targetId('user_id')) {
      $account = $this->entityTypeManager->getStorage('user')->load($uid);
      $account?->block()->save();
    }
    $this->auditLogger->log('employee.deactivated', $employee, 'Deactivated employee ' . $employee->get('employee_number')->value, ['reason' => mb_substr($reason, 0, 255)]);
    return $employee;
  }

  /**
   * Generates the next sequential employee number (EMP-00001).
   */
  public function nextEmployeeNumber(): string {
    $max = $this->database->query("SELECT MAX(CAST(SUBSTRING(employee_number, 5) AS UNSIGNED)) FROM {hr_employee}")->fetchField();
    return sprintf('EMP-%05d', ((int) $max) + 1);
  }

  /**
   * Copies whitelisted values onto the entity.
   */
  private function apply(Employee $employee, array $values): void {
    foreach (self::WRITABLE as $field) {
      if (array_key_exists($field, $values)) {
        $value = $values[$field];
        $employee->set($field, $value === '' ? NULL : $value);
      }
    }
  }

  /**
   * Ensures required values are present.
   */
  private function assertRequired(array $values, array $required): void {
    $errors = [];
    foreach ($required as $field) {
      if (!isset($values[$field]) || $values[$field] === '') {
        $errors[$field] = 'This field is required.';
      }
    }
    ValidationException::throwIf($errors);
  }

  /**
   * Throws unless the current user can manage employees.
   */
  private function assertCanManage(): void {
    if (!$this->currentUser->hasPermission('manage employees')) {
      throw HrflowException::forbidden();
    }
  }

}
