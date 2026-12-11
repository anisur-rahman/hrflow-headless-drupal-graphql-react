<?php

declare(strict_types=1);

namespace Drupal\hrflow_recruitment;

use Drupal\Core\Access\AccessResult;
use Drupal\Core\Access\AccessResultInterface;
use Drupal\Core\Entity\EntityAccessControlHandler;
use Drupal\Core\Entity\EntityInterface;
use Drupal\Core\Session\AccountInterface;

/**
 * Recruiters manage everything; employees may view open job postings.
 */
final class RecruitmentAccessControlHandler extends EntityAccessControlHandler {

  /**
   * {@inheritdoc}
   */
  protected function checkAccess(EntityInterface $entity, $operation, AccountInterface $account): AccessResultInterface {
    if ($account->hasPermission('manage recruitment')) {
      return AccessResult::allowed()->cachePerPermissions();
    }
    if ($operation === 'view' && $entity->getEntityTypeId() === 'hr_job_posting') {
      return AccessResult::allowedIf($account->hasPermission('view job postings') && $entity->get('status')->value === 'open')
        ->cachePerPermissions()
        ->addCacheableDependency($entity);
    }
    return AccessResult::neutral()->cachePerPermissions();
  }

}
