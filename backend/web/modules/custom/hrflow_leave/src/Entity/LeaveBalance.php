<?php

declare(strict_types=1);

namespace Drupal\hrflow_leave\Entity;

use Drupal\Core\Entity\Attribute\ContentEntityType;
use Drupal\Core\Entity\EntityTypeInterface;
use Drupal\Core\Field\BaseFieldDefinition;
use Drupal\Core\StringTranslation\TranslatableMarkup;
use Drupal\hrflow_core\Entity\HrEntityBase;
use Drupal\hrflow_employee\Access\EmployeeOwnedAccessControlHandler;
use Drupal\views\EntityViewsData;

/**
 * Yearly leave balance per employee and leave type.
 */
#[ContentEntityType(
  id: 'hr_leave_balance',
  label: new TranslatableMarkup('Leave balance'),
  label_collection: new TranslatableMarkup('Leave balances'),
  entity_keys: ['id' => 'id', 'uuid' => 'uuid'],
  handlers: [
    'access' => EmployeeOwnedAccessControlHandler::class,
    'views_data' => EntityViewsData::class,
  ],
  base_table: 'hr_leave_balance',
  admin_permission: 'manage leave',
)]
final class LeaveBalance extends HrEntityBase {

  /**
   * {@inheritdoc}
   */
  public static function baseFieldDefinitions(EntityTypeInterface $entity_type): array {
    $fields = parent::baseFieldDefinitions($entity_type);
    $fields['employee'] = self::referenceField('Employee', 'hr_employee', TRUE);
    $fields['leave_type'] = self::listField('Leave type', LeaveRequest::TYPES);
    $fields['year'] = BaseFieldDefinition::create('integer')->setLabel('Year')->setRequired(TRUE);
    foreach (['entitled' => 'Entitled days', 'used' => 'Used days', 'pending' => 'Pending days'] as $name => $label) {
      $fields[$name] = BaseFieldDefinition::create('decimal')
        ->setLabel($label)
        ->setSetting('precision', 6)
        ->setSetting('scale', 1)
        ->setDefaultValue(0);
    }
    return $fields;
  }

  /**
   * Days still available to request.
   */
  public function available(): float {
    return (float) $this->get('entitled')->value - (float) $this->get('used')->value - (float) $this->get('pending')->value;
  }

}
