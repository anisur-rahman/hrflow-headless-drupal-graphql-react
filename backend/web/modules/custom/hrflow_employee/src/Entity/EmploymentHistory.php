<?php

declare(strict_types=1);

namespace Drupal\hrflow_employee\Entity;

use Drupal\Core\Entity\Attribute\ContentEntityType;
use Drupal\Core\Entity\EntityTypeInterface;
use Drupal\Core\StringTranslation\TranslatableMarkup;
use Drupal\hrflow_core\Entity\HrEntityBase;
use Drupal\hrflow_employee\Access\EmployeeOwnedAccessControlHandler;
use Drupal\views\EntityViewsData;

/**
 * Employment history event (hire, promotion, transfer, termination...).
 */
#[ContentEntityType(
  id: 'hr_employment_history',
  label: new TranslatableMarkup('Employment history entry'),
  label_collection: new TranslatableMarkup('Employment history'),
  entity_keys: ['id' => 'id', 'uuid' => 'uuid', 'label' => 'description'],
  handlers: [
    'access' => EmployeeOwnedAccessControlHandler::class,
    'views_data' => EntityViewsData::class,
  ],
  base_table: 'hr_employment_history',
  admin_permission: 'manage employees',
)]
final class EmploymentHistory extends HrEntityBase {

  public const TYPES = [
    'hire' => 'Hire',
    'promotion' => 'Promotion',
    'transfer' => 'Transfer',
    'manager_change' => 'Manager change',
    'compensation' => 'Compensation change',
    'status_change' => 'Status change',
    'termination' => 'Termination',
  ];

  /**
   * {@inheritdoc}
   */
  public static function baseFieldDefinitions(EntityTypeInterface $entity_type): array {
    $fields = parent::baseFieldDefinitions($entity_type);
    $fields['employee'] = self::referenceField('Employee', 'hr_employee', TRUE);
    $fields['change_type'] = self::listField('Change type', self::TYPES);
    $fields['effective_date'] = self::dateField('Effective date', TRUE);
    $fields['description'] = self::stringField('Description', 255);
    $fields['from_position'] = self::referenceField('Previous position', 'hr_position');
    $fields['to_position'] = self::referenceField('New position', 'hr_position');
    $fields['from_department'] = self::referenceField('Previous department', 'hr_department');
    $fields['to_department'] = self::referenceField('New department', 'hr_department');
    return $fields;
  }

}
