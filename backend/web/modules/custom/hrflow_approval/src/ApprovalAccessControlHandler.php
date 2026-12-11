<?php

declare(strict_types=1);

namespace Drupal\hrflow_approval;

use Drupal\Core\Access\AccessResult;
use Drupal\Core\Access\AccessResultInterface;
use Drupal\Core\Entity\EntityInterface;
use Drupal\Core\Session\AccountInterface;
use Drupal\hrflow_employee\Access\EmployeeOwnedAccessControlHandler;

/**
 * Requester, current approver, HR queue members and managers may view.
 */
final class ApprovalAccessControlHandler extends EmployeeOwnedAccessControlHandler {

  /**
   * {@inheritdoc}
   */
  protected function checkAccess(EntityInterface $entity, $operation, AccountInterface $account): AccessResultInterface {
    if ($account->hasPermission('administer hrflow') || ($operation === 'view' && $account->hasPermission('view all approvals'))) {
      return AccessResult::allowed()->cachePerPermissions();
    }
    if ($operation !== 'view') {
      return AccessResult::neutral();
    }
    $me = $this->hrAccess->employeeIdFor($account);
    $requester = (int) $entity->get('requester')->target_id;
    $allowed = ($me && ($me === $requester || $me === (int) $entity->get('approver')->target_id))
      || ($entity->get('approver_role')->value === 'hr' && $account->hasPermission('process hr approvals'))
      || ($requester && $this->hrAccess->isManagerOf($account, $requester));
    return AccessResult::allowedIf($allowed)->cachePerUser()->addCacheableDependency($entity);
  }

}
