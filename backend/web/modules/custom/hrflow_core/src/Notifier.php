<?php

declare(strict_types=1);

namespace Drupal\hrflow_core;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Queue\QueueFactory;
use Drupal\user\UserDataInterface;

/**
 * Creates in-app notifications and queues optional email delivery.
 */
final class Notifier {

  public const QUEUE = 'hrflow_notification_mail';

  public function __construct(
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly QueueFactory $queueFactory,
    private readonly UserDataInterface $userData,
  ) {}

  /**
   * Notifies a user in-app and, if they opted in, by email (queued).
   */
  public function notify(int $uid, string $message, string $link = '', string $type = 'info'): void {
    if ($uid <= 0) {
      return;
    }
    $notification = $this->entityTypeManager->getStorage('hr_notification')->create([
      'recipient' => $uid,
      'message' => mb_substr($message, 0, 512),
      'link' => $link,
      'type' => $type,
    ]);
    $notification->save();
    if ($this->emailEnabled($uid)) {
      $this->queueFactory->get(self::QUEUE)->createItem([
        'notification_id' => $notification->id(),
      ]);
    }
  }

  /**
   * Whether a user receives email notifications (default: yes).
   */
  public function emailEnabled(int $uid): bool {
    $value = $this->userData->get('hrflow_core', $uid, 'email_notifications');
    return $value === NULL ? TRUE : (bool) $value;
  }

  /**
   * Stores the email notification preference.
   */
  public function setEmailEnabled(int $uid, bool $enabled): void {
    $this->userData->set('hrflow_core', $uid, 'email_notifications', (int) $enabled);
  }

}
