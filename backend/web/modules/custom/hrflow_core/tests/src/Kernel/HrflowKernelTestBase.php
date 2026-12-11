<?php

declare(strict_types=1);

namespace Drupal\Tests\hrflow_core\Kernel;

use Drupal\Core\Session\AccountInterface;
use Drupal\hrflow_employee\Entity\Employee;
use Drupal\KernelTests\KernelTestBase;
use Drupal\Tests\user\Traits\UserCreationTrait;

/**
 * Shared setup for HRFlow kernel tests.
 */
abstract class HrflowKernelTestBase extends KernelTestBase {

  use UserCreationTrait;

  /**
   * {@inheritdoc}
   */
  protected static $modules = [
    'system',
    'user',
    'field',
    'options',
    'datetime',
    'file',
    'views',
    'serialization',
    'hrflow_core',
    'hrflow_employee',
    'hrflow_approval',
    'hrflow_leave',
    'hrflow_document',
    'hrflow_benefits',
    'hrflow_recruitment',
    'hrflow_onboarding',
    'hrflow_reporting',
    'hrflow_graphql',
  ];

  /**
   * Running employee number counter.
   */
  protected int $employeeCounter = 0;

  /**
   * {@inheritdoc}
   */
  protected function setUp(): void {
    parent::setUp();
    $this->installEntitySchema('user');
    $this->installEntitySchema('file');
    foreach ([
      'hr_audit_log', 'hr_notification', 'hr_department', 'hr_position', 'hr_location',
      'hr_employee', 'hr_employment_history', 'hr_approval', 'hr_leave_request',
      'hr_leave_balance', 'hr_document', 'hr_benefit_plan', 'hr_benefit_enrollment',
      'hr_job_posting', 'hr_job_application', 'hr_onboarding',
    ] as $entityType) {
      $this->installEntitySchema($entityType);
    }
    $this->installSchema('file', ['file_usage']);
    $this->installSchema('user', ['users_data']);
    $this->installConfig(['user', 'hrflow_core']);
    // Occupy uid 1 so test users are not super administrators.
    $this->createUser([], 'placeholder-admin');
  }

  /**
   * Creates an employee, optionally linked to a user account.
   */
  protected function createEmployee(array $values = [], ?AccountInterface $account = NULL): Employee {
    $this->employeeCounter++;
    /** @var \Drupal\hrflow_employee\Entity\Employee $employee */
    $employee = $this->container->get('entity_type.manager')->getStorage('hr_employee')->create($values + [
      'employee_number' => sprintf('EMP-%05d', $this->employeeCounter),
      'first_name' => 'Test',
      'last_name' => 'Person ' . $this->employeeCounter,
      'email' => 'person' . $this->employeeCounter . '@hrflow.example',
      'hire_date' => '2020-01-06',
      'employment_type' => 'full_time',
      'status' => 'active',
      'salary' => 85000,
      'date_of_birth' => '1990-01-01',
      'user_id' => $account?->id(),
    ]);
    $employee->save();
    $this->container->get('hrflow_employee.access')->reset();
    return $employee;
  }

  /**
   * Creates a user plus linked employee with the given permissions.
   *
   * @return array{0: \Drupal\user\UserInterface, 1: \Drupal\hrflow_employee\Entity\Employee}
   *   The account and employee.
   */
  protected function createStaff(array $permissions, array $employeeValues = []): array {
    $account = $this->createUser(array_merge(['access hrflow api'], $permissions));
    $employee = $this->createEmployee($employeeValues, $account);
    return [$account, $employee];
  }

  /**
   * A future Monday (Y-m-d) a given number of weeks from now.
   */
  protected function futureMonday(int $weeks = 4): string {
    $date = new \DateTimeImmutable("+$weeks weeks");
    while ($date->format('N') !== '1') {
      $date = $date->modify('+1 day');
    }
    // Avoid crossing into another year for multi-day requests.
    if ($date->format('m') === '12' && (int) $date->format('d') > 20) {
      $date = $date->modify('+3 weeks');
      while ($date->format('N') !== '1') {
        $date = $date->modify('+1 day');
      }
    }
    return $date->format('Y-m-d');
  }

}
