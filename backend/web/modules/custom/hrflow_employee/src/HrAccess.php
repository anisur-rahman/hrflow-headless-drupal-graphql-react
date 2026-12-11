<?php

declare(strict_types=1);

namespace Drupal\hrflow_employee;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Session\AccountInterface;
use Drupal\hrflow_employee\Entity\Employee;

/**
 * Record-level authorization rules for HR data.
 *
 * Central place that answers "who may see whose data". Used by entity
 * access handlers and by GraphQL resolvers to filter list queries, so that
 * list results and single-entity access always agree.
 */
class HrAccess {

  /**
   * Static cache of employee ids keyed by user id.
   *
   * @var array<int, int|null>
   */
  private array $employeeIds = [];

  /**
   * Static cache of report ids keyed by manager employee id.
   *
   * @var array<int, int[]>
   */
  private array $reports = [];

  public function __construct(
    private readonly EntityTypeManagerInterface $entityTypeManager,
  ) {}

  /**
   * Returns the employee id linked to a user account.
   */
  public function employeeIdFor(AccountInterface $account): ?int {
    $uid = (int) $account->id();
    if ($uid === 0) {
      return NULL;
    }
    if (!array_key_exists($uid, $this->employeeIds)) {
      $ids = $this->entityTypeManager->getStorage('hr_employee')->getQuery()
        ->accessCheck(FALSE)
        ->condition('user_id', $uid)
        ->range(0, 1)
        ->execute();
      $this->employeeIds[$uid] = $ids ? (int) reset($ids) : NULL;
    }
    return $this->employeeIds[$uid];
  }

  /**
   * Returns the employee entity linked to a user account.
   */
  public function employeeFor(AccountInterface $account): ?Employee {
    $id = $this->employeeIdFor($account);
    return $id ? $this->entityTypeManager->getStorage('hr_employee')->load($id) : NULL;
  }

  /**
   * Direct and indirect reports of a manager (excluding the manager).
   *
   * @return int[]
   *   Employee ids.
   */
  public function reportIds(int $managerId): array {
    if (!isset($this->reports[$managerId])) {
      $storage = $this->entityTypeManager->getStorage('hr_employee');
      $found = [];
      $frontier = [$managerId];
      // Breadth-first walk down the reporting tree; the depth limit guards
      // against corrupted data even though cycles are prevented on save.
      for ($depth = 0; $frontier && $depth < 15; $depth++) {
        $ids = $storage->getQuery()
          ->accessCheck(FALSE)
          ->condition('manager', $frontier, 'IN')
          ->execute();
        $ids = array_diff(array_map('intval', $ids), $found, [$managerId]);
        $found = array_merge($found, $ids);
        $frontier = array_values($ids);
      }
      $this->reports[$managerId] = $found;
    }
    return $this->reports[$managerId];
  }

  /**
   * Employee ids whose records the account may view, or NULL for "all".
   *
   * Own record, everyone below in the reporting tree and the management
   * chain above.
   *
   * @return int[]|null
   *   NULL when unrestricted.
   */
  public function visibleEmployeeIds(AccountInterface $account): ?array {
    if ($account->hasPermission('view all employees')) {
      return NULL;
    }
    $own = $this->employeeIdFor($account);
    if (!$own) {
      return [];
    }
    return array_values(array_unique(array_merge([$own], $this->reportIds($own), $this->managerChainIds($own))));
  }

  /**
   * Managers above an employee (direct manager first).
   *
   * Employees may see the basic record of their reporting line upwards so
   * that "my manager" works without exposing the rest of the company.
   *
   * @return int[]
   *   Employee ids.
   */
  public function managerChainIds(int $employeeId): array {
    $chain = [];
    $storage = $this->entityTypeManager->getStorage('hr_employee');
    $current = $storage->load($employeeId)?->get('manager')->target_id;
    while ($current && !in_array((int) $current, $chain, TRUE) && count($chain) < 15) {
      $chain[] = (int) $current;
      $current = $storage->load($current)?->get('manager')->target_id;
    }
    return $chain;
  }

  /**
   * Whether the account may view an employee record.
   */
  public function canViewEmployee(AccountInterface $account, int $employeeId): bool {
    $visible = $this->visibleEmployeeIds($account);
    return $visible === NULL || in_array($employeeId, $visible, TRUE);
  }

  /**
   * Whether the account may view sensitive fields of an employee.
   */
  public function canViewSensitive(AccountInterface $account, int $employeeId): bool {
    return $account->hasPermission('view sensitive employee data')
      || $this->employeeIdFor($account) === $employeeId;
  }

  /**
   * Whether the account manages (directly or indirectly) the employee.
   */
  public function isManagerOf(AccountInterface $account, int $employeeId): bool {
    $own = $this->employeeIdFor($account);
    return $own !== NULL && $own !== $employeeId && in_array($employeeId, $this->reportIds($own), TRUE);
  }

  /**
   * Clears static caches (after reporting lines change).
   */
  public function reset(): void {
    $this->employeeIds = [];
    $this->reports = [];
  }

}
