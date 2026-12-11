<?php

declare(strict_types=1);

namespace Drupal\hrflow_document;

use Drupal\Core\Access\AccessResult;
use Drupal\Core\Access\AccessResultInterface;
use Drupal\Core\Entity\EntityInterface;
use Drupal\Core\Session\AccountInterface;
use Drupal\hrflow_employee\Access\EmployeeOwnedAccessControlHandler;

/**
 * Document access by access level.
 *
 * Company documents (no employee):
 * - all_employees: any API user; managers: people managers; hr_only: HR.
 * Employee documents:
 * - the employee (unless hr_only); their managers when level is "managers".
 */
final class DocumentAccessControlHandler extends EmployeeOwnedAccessControlHandler {

  /**
   * {@inheritdoc}
   */
  protected function checkAccess(EntityInterface $entity, $operation, AccountInterface $account): AccessResultInterface {
    if ($account->hasPermission('manage documents')) {
      return AccessResult::allowed()->cachePerPermissions();
    }
    if ($operation !== 'view') {
      return AccessResult::neutral()->cachePerPermissions();
    }
    $level = $entity->get('access_level')->value;
    $employeeId = (int) $entity->get('employee')->target_id;
    $me = $this->hrAccess->employeeIdFor($account);
    if (!$employeeId) {
      $allowed = match ($level) {
        'all_employees' => $account->hasPermission('access hrflow api'),
        'managers' => $me && $this->hrAccess->reportIds($me) !== [],
        default => FALSE,
      };
    }
    else {
      $allowed = ($level !== 'hr_only' && $me === $employeeId)
        || ($level === 'managers' && $this->hrAccess->isManagerOf($account, $employeeId));
    }
    return AccessResult::allowedIf($allowed)->cachePerUser()->addCacheableDependency($entity);
  }

}
