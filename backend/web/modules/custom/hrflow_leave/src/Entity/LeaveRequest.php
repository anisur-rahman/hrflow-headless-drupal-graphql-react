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
 * Leave request.
 */
#[ContentEntityType(
  id: 'hr_leave_request',
  label: new TranslatableMarkup('Leave request'),
  label_collection: new TranslatableMarkup('Leave requests'),
  entity_keys: ['id' => 'id', 'uuid' => 'uuid', 'label' => 'reason'],
  handlers: [
    'access' => EmployeeOwnedAccessControlHandler::class,
    'views_data' => EntityViewsData::class,
  ],
  base_table: 'hr_leave_request',
  admin_permission: 'manage leave',
)]
final class LeaveRequest extends HrEntityBase {

  public const TYPES = [
    'annual' => 'Annual leave',
    'sick' => 'Sick leave',
    'personal' => 'Personal leave',
    'unpaid' => 'Unpaid leave',
  ];
  public const STATUSES = [
    'pending' => 'Pending',
    'approved' => 'Approved',
    'rejected' => 'Rejected',
    'cancelled' => 'Cancelled',
  ];

  /**
   * {@inheritdoc}
   */
  public static function baseFieldDefinitions(EntityTypeInterface $entity_type): array {
    $fields = parent::baseFieldDefinitions($entity_type);
    $fields['employee'] = self::referenceField('Employee', 'hr_employee', TRUE);
    $fields['leave_type'] = self::listField('Leave type', self::TYPES);
    $fields['start_date'] = self::dateField('Start date', TRUE);
    $fields['end_date'] = self::dateField('End date', TRUE);
    $fields['days'] = BaseFieldDefinition::create('decimal')->setLabel('Working days')->setSetting('precision', 6)->setSetting('scale', 1);
    $fields['reason'] = self::stringField('Reason', 500);
    $fields['status'] = self::listField('Status', self::STATUSES, 'pending');
    $fields['decision_comment'] = self::stringField('Decision comment', 1000);
    $fields['decided_by'] = self::referenceField('Decided by', 'hr_employee');
    $fields['decided'] = BaseFieldDefinition::create('timestamp')->setLabel('Decided at');
    return $fields;
  }

  /**
   * Label used in approvals and notifications.
   */
  public function label(): string {
    $employee = $this->get('employee')->entity;
    return sprintf('%s for %s (%s to %s)',
      self::TYPES[$this->get('leave_type')->value] ?? 'Leave',
      $employee?->label() ?? 'employee',
      $this->get('start_date')->value,
      $this->get('end_date')->value,
    );
  }

}
