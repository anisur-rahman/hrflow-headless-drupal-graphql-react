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
 * Department in the organization hierarchy.
 */
#[ContentEntityType(
  id: 'hr_department',
  label: new TranslatableMarkup('Department'),
  label_collection: new TranslatableMarkup('Departments'),
  entity_keys: ['id' => 'id', 'uuid' => 'uuid', 'label' => 'name'],
  handlers: [
    'access' => OrganizationAccessControlHandler::class,
    'views_data' => EntityViewsData::class,
  ],
  base_table: 'hr_department',
  admin_permission: 'manage organization',
)]
final class Department extends HrEntityBase {

  /**
   * {@inheritdoc}
   */
  public static function baseFieldDefinitions(EntityTypeInterface $entity_type): array {
    $fields = parent::baseFieldDefinitions($entity_type);
    $fields['name'] = self::stringField('Name', 128, TRUE);
    $fields['code'] = self::stringField('Code', 16, TRUE)->addConstraint('UniqueField');
    $fields['description'] = BaseFieldDefinition::create('string_long')->setLabel('Description');
    $fields['parent'] = self::referenceField('Parent department', 'hr_department');
    $fields['head'] = self::referenceField('Department head', 'hr_employee');
    return $fields;
  }

}
