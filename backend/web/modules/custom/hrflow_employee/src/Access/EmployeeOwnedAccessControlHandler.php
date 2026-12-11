<?php

declare(strict_types=1);

namespace Drupal\hrflow_employee\Access;

use Drupal\Core\Access\AccessResult;
use Drupal\Core\Access\AccessResultInterface;
use Drupal\Core\Entity\EntityAccessControlHandler;
use Drupal\Core\Entity\EntityHandlerInterface;
use Drupal\Core\Entity\EntityInterface;
use Drupal\Core\Entity\EntityTypeInterface;
use Drupal\Core\Session\AccountInterface;
use Drupal\hrflow_employee\HrAccess;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Generic access for records that belong to an employee.
 *
 * Used by leave requests, balances, enrollments, history and similar
 * entities that have an "employee" reference field:
 * - The entity type's admin permission grants full access (HR).
 * - The employee and their managers may view.
 * - Writes go through service classes that perform workflow checks.
 */
class EmployeeOwnedAccessControlHandler extends EntityAccessControlHandler implements EntityHandlerInterface {

  public function __construct(EntityTypeInterface $entity_type, protected readonly HrAccess $hrAccess) {
    parent::__construct($entity_type);
  }

  /**
   * {@inheritdoc}
   */
  public static function createInstance(ContainerInterface $container, EntityTypeInterface $entity_type): static {
    return new static($entity_type, $container->get('hrflow_employee.access'));
  }

  /**
   * {@inheritdoc}
   */
  protected function checkAccess(EntityInterface $entity, $operation, AccountInterface $account): AccessResultInterface {
    $admin = $this->entityType->getAdminPermission();
    if ($admin && $account->hasPermission($admin)) {
      return AccessResult::allowed()->cachePerPermissions();
    }
    if ($operation === 'view') {
      $employeeId = (int) $entity->get('employee')->target_id;
      $allowed = $this->hrAccess->employeeIdFor($account) === $employeeId
        || $this->hrAccess->isManagerOf($account, $employeeId);
      return AccessResult::allowedIf($allowed)->cachePerUser()->addCacheableDependency($entity);
    }
    return AccessResult::neutral()->cachePerPermissions();
  }

}
