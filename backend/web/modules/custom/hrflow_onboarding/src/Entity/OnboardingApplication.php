<?php

declare(strict_types=1);

namespace Drupal\hrflow_onboarding\Entity;

use Drupal\Core\Entity\Attribute\ContentEntityType;
use Drupal\Core\Entity\EntityTypeInterface;
use Drupal\Core\Field\BaseFieldDefinition;
use Drupal\Core\StringTranslation\TranslatableMarkup;
use Drupal\hrflow_core\Entity\HrEntityBase;
use Drupal\hrflow_employee\Access\EmployeeOwnedAccessControlHandler;
use Drupal\views\EntityViewsData;

/**
 * Onboarding application (wizard state + submission).
 */
#[ContentEntityType(
  id: 'hr_onboarding',
  label: new TranslatableMarkup('Onboarding application'),
  label_collection: new TranslatableMarkup('Onboarding applications'),
  entity_keys: ['id' => 'id', 'uuid' => 'uuid', 'label' => 'tracking_number'],
  handlers: [
    'access' => EmployeeOwnedAccessControlHandler::class,
    'views_data' => EntityViewsData::class,
  ],
  base_table: 'hr_onboarding',
  admin_permission: 'manage onboarding',
)]
final class OnboardingApplication extends HrEntityBase {

  public const STATUSES = [
    'draft' => 'Draft',
    'submitted' => 'Submitted',
    'approved' => 'Approved',
    'rejected' => 'Rejected',
  ];

  public const STEPS = 10;

  /**
   * {@inheritdoc}
   */
  public static function baseFieldDefinitions(EntityTypeInterface $entity_type): array {
    $fields = parent::baseFieldDefinitions($entity_type);
    $fields['tracking_number'] = self::stringField('Tracking number', 32, TRUE)->addConstraint('UniqueField');
    $fields['employee'] = self::referenceField('Employee', 'hr_employee', TRUE);
    $fields['status'] = self::listField('Status', self::STATUSES, 'draft');
    $fields['current_step'] = BaseFieldDefinition::create('integer')->setLabel('Current step')->setDefaultValue(1);
    $fields['completed_steps'] = BaseFieldDefinition::create('string')->setLabel('Completed steps (CSV)')->setDefaultValue('');
    $fields['data'] = BaseFieldDefinition::create('string_long')->setLabel('Form data (JSON)');
    $fields['submitted'] = BaseFieldDefinition::create('timestamp')->setLabel('Submitted at');
    return $fields;
  }

  /**
   * Completed step numbers.
   *
   * @return int[]
   *   Step numbers.
   */
  public function completedSteps(): array {
    $raw = (string) $this->get('completed_steps')->value;
    return $raw === '' ? [] : array_map('intval', explode(',', $raw));
  }

}
