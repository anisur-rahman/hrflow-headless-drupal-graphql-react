<?php

declare(strict_types=1);

namespace Drupal\Tests\hrflow_employee\Kernel;

use Drupal\hrflow_core\Exception\HrflowException;
use Drupal\hrflow_core\Exception\ValidationException;
use Drupal\Tests\hrflow_core\Kernel\HrflowKernelTestBase;
use PHPUnit\Framework\Attributes\Group;

/**
 * Record- and field-level access, reporting lines and history.
 */
#[Group('hrflow')]
final class EmployeeAccessTest extends HrflowKernelTestBase {

  /**
   * Managers see their reporting line; employees see only themselves.
   */
  public function testRecordLevelAccess(): void {
    [$managerAccount, $manager] = $this->createStaff([]);
    [$employeeAccount, $employee] = $this->createStaff([], []);
    $employee->set('manager', $manager->id())->save();
    $indirect = $this->createEmployee();
    $indirect->set('manager', $employee->id())->save();
    $peer = $this->createEmployee();
    $this->container->get('hrflow_employee.access')->reset();
    $this->container->get('entity_type.manager')->getAccessControlHandler('hr_employee')->resetCache();

    $this->assertTrue($employee->access('view', $managerAccount), 'Manager sees direct report.');
    $this->assertTrue($indirect->access('view', $managerAccount), 'Manager sees indirect report.');
    $this->assertFalse($peer->access('view', $managerAccount), 'Manager does not see other teams.');
    $this->assertTrue($manager->access('view', $employeeAccount), 'Employee sees their manager.');
    $this->assertFalse($peer->access('view', $employeeAccount));
    $this->assertFalse($employee->access('update', $managerAccount), 'Managers cannot edit records.');

    $hr = $this->createUser(['access hrflow api', 'view all employees', 'manage employees']);
    $this->assertTrue($peer->access('view', $hr));
    $this->assertTrue($peer->access('update', $hr));
  }

  /**
   * Salary and personal data are visible to the employee and HR only.
   */
  public function testSensitiveFieldAccess(): void {
    [$managerAccount, $manager] = $this->createStaff([]);
    [$employeeAccount, $employee] = $this->createStaff([]);
    $employee->set('manager', $manager->id())->save();
    $this->container->get('hrflow_employee.access')->reset();

    $this->assertFalse($employee->get('salary')->access('view', $managerAccount), 'Manager cannot see report salary.');
    $this->assertFalse($employee->get('date_of_birth')->access('view', $managerAccount));
    $this->assertTrue($employee->get('salary')->access('view', $employeeAccount), 'Employee sees own salary.');
    $this->assertTrue($employee->get('first_name')->access('view', $managerAccount));

    $hr = $this->createUser(['access hrflow api', 'view sensitive employee data']);
    $this->assertTrue($employee->get('salary')->access('view', $hr));
  }

  /**
   * Circular reporting relationships are rejected by validation.
   */
  public function testCircularManagerIsRejected(): void {
    $a = $this->createEmployee();
    $b = $this->createEmployee(['manager' => $a->id()]);
    $c = $this->createEmployee(['manager' => $b->id()]);

    $a->set('manager', $c->id());
    $violations = $a->validate();
    $this->assertCount(1, $violations);
    $this->assertStringContainsString('circular', (string) $violations[0]->getMessage());

    $a->set('manager', $a->id());
    $this->assertStringContainsString('own manager', (string) $a->validate()[0]->getMessage());
  }

  /**
   * EmployeeService enforces permissions, writes history and audits.
   */
  public function testEmployeeServiceLifecycle(): void {
    $service = $this->container->get('hrflow_employee.employee_service');
    [$employeeAccount] = $this->createStaff([]);
    $this->setCurrentUser($employeeAccount);
    try {
      $service->create([
        'first_name' => 'X',
        'last_name' => 'Y',
        'email' => 'x@y.example',
        'hire_date' => '2026-01-05',
      ]);
      $this->fail('Employees must not create employee records.');
    }
    catch (HrflowException $e) {
      $this->assertSame(HrflowException::FORBIDDEN, $e->getErrorCode());
    }

    $hr = $this->createUser(['access hrflow api', 'manage employees', 'view sensitive employee data']);
    $this->setCurrentUser($hr);
    try {
      $service->create(['first_name' => 'X']);
      $this->fail('Required fields are validated.');
    }
    catch (ValidationException $e) {
      $this->assertArrayHasKey('email', $e->getFieldErrors());
    }

    $department = $this->container->get('entity_type.manager')->getStorage('hr_department')->create([
      'name' => 'Engineering',
      'code' => 'ENG',
    ]);
    $department->save();
    $created = $service->create([
      'first_name' => 'Ada',
      'last_name' => 'Lovelace',
      'email' => 'ada@hrflow.example',
      'hire_date' => '2026-01-05',
    ]);
    $this->assertMatchesRegularExpression('/^EMP-\d{5}$/', $created->get('employee_number')->value);

    $service->update($created, ['department' => $department->id(), 'salary' => 120000]);
    $history = $this->container->get('entity_type.manager')->getStorage('hr_employment_history')->loadByProperties(['employee' => $created->id()]);
    $types = array_map(fn($h) => $h->get('change_type')->value, $history);
    $this->assertContains('hire', $types);
    $this->assertContains('transfer', $types);

    $service->deactivate($created, date('Y-m-d'), 'Resigned');
    $this->assertSame('inactive', $created->get('status')->value);

    $logs = $this->container->get('entity_type.manager')->getStorage('hr_audit_log')->loadByProperties([
      'target_id' => $created->id(),
      'target_type' => 'hr_employee',
    ]);
    $actions = array_map(fn($l) => $l->get('action')->value, $logs);
    $this->assertEqualsCanonicalizing([
      'employee.created',
      'employee.updated',
      'employee.deactivated',
    ], array_values($actions));
    foreach ($logs as $log) {
      $this->assertStringNotContainsString('120000', (string) $log->get('details')->value, 'Salary values never reach the audit log.');
    }
    $this->assertFalse(reset($logs)->access('update', $hr), 'Audit log entries are immutable.');
  }

}
