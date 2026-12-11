<?php

declare(strict_types=1);

namespace Drupal\hrflow_employee\Access;

use Drupal\Core\Access\AccessResult;
use Drupal\Core\Access\AccessResultInterface;
use Drupal\Core\Entity\EntityAccessControlHandler;
use Drupal\Core\Entity\EntityHandlerInterface;
use Drupal\Core\Entity\EntityInterface;
use Drupal\Core\Entity\EntityTypeInterface;
use Drupal\Core\Field\FieldDefinitionInterface;
use Drupal\Core\Field\FieldItemListInterface;
use Drupal\Core\Session\AccountInterface;
use Drupal\hrflow_employee\Entity\Employee;
use Drupal\hrflow_employee\HrAccess;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Record and field level access for employees.
 *
 * - view: own record, reporting line, or "view all employees".
 * - update/delete: "manage employees".
 * - sensitive fields (salary, DOB...): own record or
 *   "view sensitive employee data".
 */
final class EmployeeAccessControlHandler extends EntityAccessControlHandler implements EntityHandlerInterface {

  public function __construct(EntityTypeInterface $entity_type, private readonly HrAccess $hrAccess) {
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
    if ($account->hasPermission('manage employees')) {
      return AccessResult::allowed()->cachePerPermissions();
    }
    if ($operation === 'view') {
      return AccessResult::allowedIf($this->hrAccess->canViewEmployee($account, (int) $entity->id()))
        ->cachePerUser()
        ->addCacheTags(['hr_employee_list']);
    }
    return AccessResult::neutral()->cachePerPermissions();
  }

  /**
   * {@inheritdoc}
   */
  protected function checkCreateAccess(AccountInterface $account, array $context, $entity_bundle = NULL): AccessResultInterface {
    return AccessResult::allowedIfHasPermission($account, 'manage employees');
  }

  /**
   * {@inheritdoc}
   */
  protected function checkFieldAccess($operation, FieldDefinitionInterface $field_definition, AccountInterface $account, ?FieldItemListInterface $items = NULL): AccessResultInterface {
    if ($operation === 'view' && $items && in_array($field_definition->getName(), Employee::SENSITIVE_FIELDS, TRUE)) {
      $employeeId = (int) $items->getEntity()->id();
      return AccessResult::allowedIf($this->hrAccess->canViewSensitive($account, $employeeId))->cachePerUser();
    }
    if ($operation === 'edit' && $field_definition->getName() === 'salary') {
      return AccessResult::allowedIfHasPermission($account, 'view sensitive employee data');
    }
    return parent::checkFieldAccess($operation, $field_definition, $account, $items);
  }

}
