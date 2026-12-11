<?php

declare(strict_types=1);

namespace Drupal\hrflow_core\Access;

use Drupal\Core\Access\AccessResult;
use Drupal\Core\Access\AccessResultInterface;
use Drupal\Core\Entity\EntityAccessControlHandler;
use Drupal\Core\Entity\EntityInterface;
use Drupal\Core\Session\AccountInterface;

/**
 * Only the recipient can see or mark a notification.
 */
final class NotificationAccessControlHandler extends EntityAccessControlHandler {

  /**
   * {@inheritdoc}
   */
  protected function checkAccess(EntityInterface $entity, $operation, AccountInterface $account): AccessResultInterface {
    $isRecipient = (int) $entity->get('recipient')->target_id === (int) $account->id();
    return AccessResult::allowedIf($isRecipient && in_array($operation, ['view', 'update'], TRUE))
      ->cachePerUser()
      ->addCacheableDependency($entity);
  }

}
