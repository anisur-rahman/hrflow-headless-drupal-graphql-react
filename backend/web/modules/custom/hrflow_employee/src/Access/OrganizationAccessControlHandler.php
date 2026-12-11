<?php

declare(strict_types=1);

namespace Drupal\hrflow_employee\Access;

use Drupal\Core\Access\AccessResult;
use Drupal\Core\Access\AccessResultInterface;
use Drupal\Core\Entity\EntityAccessControlHandler;
use Drupal\Core\Entity\EntityInterface;
use Drupal\Core\Session\AccountInterface;

/**
 * Organization structure is readable by every authenticated user.
 */
final class OrganizationAccessControlHandler extends EntityAccessControlHandler {

  /**
   * {@inheritdoc}
   */
  protected function checkAccess(EntityInterface $entity, $operation, AccountInterface $account): AccessResultInterface {
    if ($operation === 'view') {
      return AccessResult::allowedIf($account->isAuthenticated())->cachePerUser();
    }
    return AccessResult::allowedIfHasPermission($account, 'manage organization');
  }

}
