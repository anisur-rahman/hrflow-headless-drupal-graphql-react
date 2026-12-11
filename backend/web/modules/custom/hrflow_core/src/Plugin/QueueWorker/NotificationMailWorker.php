<?php

declare(strict_types=1);

namespace Drupal\hrflow_core\Plugin\QueueWorker;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Mail\MailManagerInterface;
use Drupal\Core\Plugin\ContainerFactoryPluginInterface;
use Drupal\Core\Queue\Attribute\QueueWorker;
use Drupal\Core\Queue\QueueWorkerBase;
use Drupal\Core\StringTranslation\TranslatableMarkup;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Sends queued notification emails during cron.
 */
#[QueueWorker(
  id: 'hrflow_notification_mail',
  title: new TranslatableMarkup('HRFlow notification email'),
  cron: ['time' => 30],
)]
final class NotificationMailWorker extends QueueWorkerBase implements ContainerFactoryPluginInterface {

  public function __construct(
    array $configuration,
    $plugin_id,
    $plugin_definition,
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly MailManagerInterface $mailManager,
  ) {
    parent::__construct($configuration, $plugin_id, $plugin_definition);
  }

  /**
   * {@inheritdoc}
   */
  public static function create(ContainerInterface $container, array $configuration, $plugin_id, $plugin_definition): static {
    return new static(
      $configuration,
      $plugin_id,
      $plugin_definition,
      $container->get('entity_type.manager'),
      $container->get('plugin.manager.mail'),
    );
  }

  /**
   * {@inheritdoc}
   */
  public function processItem($data): void {
    $notification = $this->entityTypeManager->getStorage('hr_notification')->load($data['notification_id'] ?? 0);
    if (!$notification) {
      return;
    }
    $account = $this->entityTypeManager->getStorage('user')->load($notification->get('recipient')->target_id);
    if (!$account || !$account->getEmail()) {
      return;
    }
    $this->mailManager->mail('hrflow_core', 'notification', $account->getEmail(), $account->getPreferredLangcode(), [
      'message' => $notification->get('message')->value,
      'link' => $notification->get('link')->value,
    ]);
  }

}
