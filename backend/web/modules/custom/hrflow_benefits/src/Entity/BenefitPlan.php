<?php

declare(strict_types=1);

namespace Drupal\hrflow_benefits\Entity;

use Drupal\Core\Entity\Attribute\ContentEntityType;
use Drupal\Core\Entity\EntityTypeInterface;
use Drupal\Core\Field\BaseFieldDefinition;
use Drupal\Core\StringTranslation\TranslatableMarkup;
use Drupal\hrflow_core\Entity\HrEntityBase;
use Drupal\hrflow_employee\Access\OrganizationAccessControlHandler;
use Drupal\views\EntityViewsData;

/**
 * Benefit plan with eligibility rules.
 */
#[ContentEntityType(
  id: 'hr_benefit_plan',
  label: new TranslatableMarkup('Benefit plan'),
  label_collection: new TranslatableMarkup('Benefit plans'),
  entity_keys: ['id' => 'id', 'uuid' => 'uuid', 'label' => 'name'],
  handlers: [
    'access' => OrganizationAccessControlHandler::class,
    'views_data' => EntityViewsData::class,
  ],
  base_table: 'hr_benefit_plan',
  admin_permission: 'manage benefits',
)]
final class BenefitPlan extends HrEntityBase {

  public const TYPES = [
    'medical' => 'Medical',
    'dental' => 'Dental',
    'vision' => 'Vision',
    'retirement' => 'Retirement',
    'life' => 'Life insurance',
  ];
  public const COVERAGE = [
    'employee_only' => 'Employee only',
    'employee_spouse' => 'Employee + spouse/partner',
    'employee_children' => 'Employee + children',
    'family' => 'Family',
  ];
  public const COVERAGE_MULTIPLIER = [
    'employee_only' => 1.0,
    'employee_spouse' => 2.0,
    'employee_children' => 1.8,
    'family' => 2.8,
  ];

  /**
   * {@inheritdoc}
   */
  public static function baseFieldDefinitions(EntityTypeInterface $entity_type): array {
    $fields = parent::baseFieldDefinitions($entity_type);
    $fields['name'] = self::stringField('Name', 128, TRUE);
    $fields['plan_type'] = self::listField('Plan type', self::TYPES);
    $fields['provider'] = self::stringField('Provider', 128);
    $fields['description'] = BaseFieldDefinition::create('string_long')->setLabel('Description');
    $fields['employee_cost'] = BaseFieldDefinition::create('decimal')->setLabel('Employee monthly cost (employee only)')->setSetting('precision', 10)->setSetting('scale', 2)->setDefaultValue(0);
    $fields['employer_cost'] = BaseFieldDefinition::create('decimal')->setLabel('Employer monthly contribution')->setSetting('precision', 10)->setSetting('scale', 2)->setDefaultValue(0);
    $fields['eligible_types'] = self::stringField('Eligible employment types (CSV)', 128)->setDefaultValue('full_time,part_time');
    $fields['min_tenure_days'] = BaseFieldDefinition::create('integer')->setLabel('Minimum tenure (days)')->setDefaultValue(0);
    $fields['active'] = BaseFieldDefinition::create('boolean')->setLabel('Active')->setDefaultValue(TRUE);
    return $fields;
  }

}
