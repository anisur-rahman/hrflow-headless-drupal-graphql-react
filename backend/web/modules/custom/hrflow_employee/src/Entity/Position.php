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
 * Job position with grade and salary band.
 */
#[ContentEntityType(
  id: 'hr_position',
  label: new TranslatableMarkup('Position'),
  label_collection: new TranslatableMarkup('Positions'),
  entity_keys: ['id' => 'id', 'uuid' => 'uuid', 'label' => 'title'],
  handlers: [
    'access' => OrganizationAccessControlHandler::class,
    'views_data' => EntityViewsData::class,
  ],
  base_table: 'hr_position',
  admin_permission: 'manage organization',
)]
final class Position extends HrEntityBase {

  /**
   * {@inheritdoc}
   */
  public static function baseFieldDefinitions(EntityTypeInterface $entity_type): array {
    $fields = parent::baseFieldDefinitions($entity_type);
    $fields['title'] = self::stringField('Title', 128, TRUE);
    $fields['code'] = self::stringField('Code', 32, TRUE)->addConstraint('UniqueField');
    $fields['grade'] = self::stringField('Grade', 16);
    $fields['department'] = self::referenceField('Department', 'hr_department');
    $fields['salary_min'] = BaseFieldDefinition::create('decimal')->setLabel('Salary minimum')->setSetting('precision', 12)->setSetting('scale', 2);
    $fields['salary_max'] = BaseFieldDefinition::create('decimal')->setLabel('Salary maximum')->setSetting('precision', 12)->setSetting('scale', 2);
    return $fields;
  }

}
