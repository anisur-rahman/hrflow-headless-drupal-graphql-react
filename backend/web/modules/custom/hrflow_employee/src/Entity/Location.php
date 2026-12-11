<?php

declare(strict_types=1);

namespace Drupal\hrflow_employee\Entity;

use Drupal\Core\Entity\Attribute\ContentEntityType;
use Drupal\Core\Entity\EntityTypeInterface;
use Drupal\Core\Field\BaseFieldDefinition;
use Drupal\Core\StringTranslation\TranslatableMarkup;
use Drupal\hrflow_core\Entity\HrEntityBase;
use Drupal\hrflow_employee\Access\OrganizationAccessControlHandler;
use Drupal\views\EntityViewsData;

/**
 * Office location.
 */
#[ContentEntityType(
  id: 'hr_location',
  label: new TranslatableMarkup('Office location'),
  label_collection: new TranslatableMarkup('Office locations'),
  entity_keys: ['id' => 'id', 'uuid' => 'uuid', 'label' => 'name'],
  handlers: [
    'access' => OrganizationAccessControlHandler::class,
    'views_data' => EntityViewsData::class,
  ],
  base_table: 'hr_location',
  admin_permission: 'manage organization',
)]
final class Location extends HrEntityBase {

  /**
   * {@inheritdoc}
   */
  public static function baseFieldDefinitions(EntityTypeInterface $entity_type): array {
    $fields = parent::baseFieldDefinitions($entity_type);
    $fields['name'] = self::stringField('Name', 128, TRUE);
    $fields['address'] = self::stringField('Street address', 255);
    $fields['city'] = self::stringField('City', 128);
    $fields['state'] = self::stringField('State / region', 64);
    $fields['country'] = self::stringField('Country', 64);
    $fields['timezone'] = self::stringField('Time zone', 64);
    $fields['latitude'] = BaseFieldDefinition::create('float')->setLabel('Latitude');
    $fields['longitude'] = BaseFieldDefinition::create('float')->setLabel('Longitude');
    return $fields;
  }

}
