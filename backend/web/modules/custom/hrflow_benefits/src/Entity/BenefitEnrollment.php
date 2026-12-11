<?php

declare(strict_types=1);

namespace Drupal\hrflow_benefits\Entity;

use Drupal\Core\Entity\Attribute\ContentEntityType;
use Drupal\Core\Entity\EntityTypeInterface;
use Drupal\Core\Field\BaseFieldDefinition;
use Drupal\Core\StringTranslation\TranslatableMarkup;
use Drupal\hrflow_core\Entity\HrEntityBase;
use Drupal\hrflow_employee\Access\EmployeeOwnedAccessControlHandler;
use Drupal\views\EntityViewsData;

/**
 * Employee enrollment in a benefit plan.
 */
#[ContentEntityType(
  id: 'hr_benefit_enrollment',
  label: new TranslatableMarkup('Benefit enrollment'),
  label_collection: new TranslatableMarkup('Benefit enrollments'),
  entity_keys: ['id' => 'id', 'uuid' => 'uuid'],
  handlers: [
    'access' => EmployeeOwnedAccessControlHandler::class,
    'views_data' => EntityViewsData::class,
  ],
  base_table: 'hr_benefit_enrollment',
  admin_permission: 'manage benefits',
)]
final class BenefitEnrollment extends HrEntityBase {

  public const STATUSES = ['active' => 'Active', 'waived' => 'Waived', 'terminated' => 'Terminated'];

  /**
   * {@inheritdoc}
   */
  public static function baseFieldDefinitions(EntityTypeInterface $entity_type): array {
    $fields = parent::baseFieldDefinitions($entity_type);
    $fields['employee'] = self::referenceField('Employee', 'hr_employee', TRUE);
    $fields['plan'] = self::referenceField('Plan', 'hr_benefit_plan', TRUE);
    $fields['plan_type'] = self::listField('Plan type', BenefitPlan::TYPES);
    $fields['coverage_level'] = self::listField('Coverage level', BenefitPlan::COVERAGE, 'employee_only');
    $fields['dependents'] = BaseFieldDefinition::create('string_long')->setLabel('Dependents (JSON)');
    $fields['status'] = self::listField('Status', self::STATUSES, 'active');
    $fields['effective_date'] = self::dateField('Effective date', TRUE);
    $fields['end_date'] = self::dateField('End date');
    $fields['monthly_cost'] = BaseFieldDefinition::create('decimal')->setLabel('Employee monthly cost')->setSetting('precision', 10)->setSetting('scale', 2);
    return $fields;
  }

}
