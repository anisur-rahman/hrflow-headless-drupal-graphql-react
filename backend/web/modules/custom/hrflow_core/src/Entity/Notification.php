<?php

declare(strict_types=1);

namespace Drupal\hrflow_core\Entity;

use Drupal\Core\Entity\Attribute\ContentEntityType;
use Drupal\Core\Entity\EntityTypeInterface;
use Drupal\Core\Field\BaseFieldDefinition;
use Drupal\Core\StringTranslation\TranslatableMarkup;
use Drupal\hrflow_core\Access\NotificationAccessControlHandler;
use Drupal\views\EntityViewsData;

/**
 * In-app notification addressed to a Drupal user.
 */
#[ContentEntityType(
  id: 'hr_notification',
  label: new TranslatableMarkup('Notification'),
  label_collection: new TranslatableMarkup('Notifications'),
  entity_keys: [
    'id' => 'id',
    'uuid' => 'uuid',
    'label' => 'message',
  ],
  handlers: [
    'access' => NotificationAccessControlHandler::class,
    'views_data' => EntityViewsData::class,
  ],
  base_table: 'hr_notification',
  admin_permission: 'administer hrflow',
)]
final class Notification extends HrEntityBase {

  /**
   * {@inheritdoc}
   */
  public static function baseFieldDefinitions(EntityTypeInterface $entity_type): array {
    $fields = parent::baseFieldDefinitions($entity_type);
    $fields['recipient'] = self::referenceField('Recipient', 'user', TRUE);
    $fields['message'] = self::stringField('Message', 512, TRUE);
    $fields['link'] = self::stringField('Link', 255);
    $fields['type'] = self::stringField('Type', 32)->setDefaultValue('info');
    $fields['is_read'] = BaseFieldDefinition::create('boolean')
      ->setLabel('Read')
      ->setDefaultValue(FALSE);
    return $fields;
  }

}
