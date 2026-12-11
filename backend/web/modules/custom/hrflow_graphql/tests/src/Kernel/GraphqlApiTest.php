<?php

declare(strict_types=1);

namespace Drupal\Tests\hrflow_graphql\Kernel;

use Drupal\Core\Session\AccountInterface;
use Drupal\Tests\hrflow_core\Kernel\HrflowKernelTestBase;
use PHPUnit\Framework\Attributes\Group;
use Drupal\user\Entity\User;

/**
 * GraphQL integration: authentication, authorization and limits.
 */
#[Group('hrflow')]
final class GraphqlApiTest extends HrflowKernelTestBase {

  /**
   * Executes a query as an account and returns the result array.
   */
  private function query(string $query, ?AccountInterface $account = NULL, array $variables = []): array {
    $this->setCurrentUser($account ?? User::getAnonymousUser());
    // A fresh server per call so the current user is picked up.
    $this->container->get('kernel')->rebuildContainer();
    return $this->container->get('hrflow_graphql.server')->execute($query, $variables)->toArray();
  }

  /**
   * Anonymous users only get "viewer: null".
   */
  public function testAnonymousAccess(): void {
    $result = $this->query('{ viewer { id } }');
    $this->assertNull($result['data']['viewer']);
    $result = $this->query('{ employees { total } }');
    $this->assertSame('UNAUTHENTICATED', $result['errors'][0]['extensions']['code']);
  }

  /**
   * Users without the API permission are rejected.
   */
  public function testApiPermissionRequired(): void {
    $account = $this->createUser([]);
    $result = $this->query('{ departments { id } }', $account);
    $this->assertSame('FORBIDDEN', $result['errors'][0]['extensions']['code']);
  }

  /**
   * Lists are scoped and sensitive fields are nulled per viewer.
   */
  public function testScopedListsAndFieldSecurity(): void {
    [, $manager] = $this->createStaff([]);
    [$employeeAccount, $employee] = $this->createStaff([]);
    $employee->set('manager', $manager->id())->save();
    $this->createEmployee();
    $this->createEmployee();

    $result = $this->query('{ employees { total items { id salary } } }', $employeeAccount);
    $this->assertSame(2, $result['data']['employees']['total'], 'Employee sees self and manager only.');
    foreach ($result['data']['employees']['items'] as $item) {
      if ((int) $item['id'] === (int) $employee->id()) {
        $this->assertEquals(85000, $item['salary']);
      }
      else {
        $this->assertNull($item['salary'], 'Salary of others is hidden.');
      }
    }

    $hr = $this->createUser(['access hrflow api', 'view all employees', 'view sensitive employee data']);
    $result = $this->query('{ employees(limit: 100) { total items { salary } } }', $hr);
    $this->assertSame(4, $result['data']['employees']['total']);
    $this->assertNotNull($result['data']['employees']['items'][0]['salary']);

    // Records outside the viewer's scope look like they do not exist.
    $peer = $this->createEmployee();
    $result = $this->query('query ($id: ID!) { employee(id: $id) { id } }', $employeeAccount, ['id' => (string) $peer->id()]);
    $this->assertSame('NOT_FOUND', $result['errors'][0]['extensions']['code']);
  }

  /**
   * Mutations enforce permissions and return structured validation errors.
   */
  public function testMutationAuthorizationAndValidation(): void {
    [$employeeAccount] = $this->createStaff([]);
    $mutation = 'mutation ($input: EmployeeInput!) { createEmployee(input: $input) { id employeeNumber } }';
    $input = [
      'input' => [
        'firstName' => 'Grace',
        'lastName' => 'Hopper',
        'email' => 'grace@hrflow.example',
        'hireDate' => '2026-02-02',
      ],
    ];

    $result = $this->query($mutation, $employeeAccount, $input);
    $this->assertSame('FORBIDDEN', $result['errors'][0]['extensions']['code']);

    $hr = $this->createUser(['access hrflow api', 'manage employees']);
    $result = $this->query($mutation, $hr, $input);
    $this->assertArrayNotHasKey('errors', $result);
    $this->assertMatchesRegularExpression('/^EMP-/', $result['data']['createEmployee']['employeeNumber']);

    // Duplicate email is a field-level validation error.
    $result = $this->query($mutation, $hr, $input);
    $this->assertSame('VALIDATION', $result['errors'][0]['extensions']['code']);
    $this->assertArrayHasKey('email', $result['errors'][0]['extensions']['fieldErrors']);
  }

  /**
   * Leave mutation end to end through GraphQL.
   */
  public function testCreateLeaveRequestMutation(): void {
    [$employeeAccount] = $this->createStaff([]);
    $start = $this->futureMonday();
    $end = date('Y-m-d', strtotime("$start +4 days"));
    $result = $this->query(
      'mutation ($input: LeaveRequestInput!) { createLeaveRequest(input: $input) { id status message leaveRequest { days leaveType } } }',
      $employeeAccount,
      ['input' => ['leaveType' => 'ANNUAL', 'startDate' => $start, 'endDate' => $end, 'reason' => 'Family vacation']],
    );
    $this->assertArrayNotHasKey('errors', $result);
    $this->assertSame('PENDING', $result['data']['createLeaveRequest']['status']);
    $this->assertSame('ANNUAL', $result['data']['createLeaveRequest']['leaveRequest']['leaveType']);
    $this->assertEquals(5, $result['data']['createLeaveRequest']['leaveRequest']['days']);
    $this->assertStringContainsString('submitted successfully', $result['data']['createLeaveRequest']['message']);
  }

  /**
   * Query depth is limited.
   */
  public function testQueryDepthLimit(): void {
    [$account] = $this->createStaff(['view all employees']);
    $deep = '{ employees { items { manager { manager { manager { manager { manager { manager { manager { manager { manager { manager { manager { id } } } } } } } } } } } } } }';
    $result = $this->query($deep, $account);
    $this->assertStringContainsString('Max query depth', $result['errors'][0]['message']);
  }

  /**
   * Unexpected exceptions never leak details.
   */
  public function testSyntaxErrorsAreReported(): void {
    [$account] = $this->createStaff([]);
    $result = $this->query('{ employees { ', $account);
    $this->assertNotEmpty($result['errors']);
    $this->assertArrayNotHasKey('data', $result);
  }

}
