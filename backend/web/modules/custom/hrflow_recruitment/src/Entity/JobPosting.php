<?php

declare(strict_types=1);

namespace Drupal\hrflow_recruitment\Entity;

use Drupal\Core\Entity\Attribute\ContentEntityType;
use Drupal\Core\Entity\EntityTypeInterface;
use Drupal\Core\Field\BaseFieldDefinition;
use Drupal\Core\StringTranslation\TranslatableMarkup;
use Drupal\hrflow_core\Entity\HrEntityBase;
use Drupal\hrflow_employee\Entity\Employee;
use Drupal\hrflow_recruitment\RecruitmentAccessControlHandler;
use Drupal\views\EntityViewsData;

/**
 * Job posting / requisition.
 */
#[ContentEntityType(
  id: 'hr_job_posting',
  label: new TranslatableMarkup('Job posting'),
  label_collection: new TranslatableMarkup('Job postings'),
  entity_keys: ['id' => 'id', 'uuid' => 'uuid', 'label' => 'title'],
  handlers: [
    'access' => RecruitmentAccessControlHandler::class,
    'views_data' => EntityViewsData::class,
  ],
  base_table: 'hr_job_posting',
  admin_permission: 'manage recruitment',
)]
final class JobPosting extends HrEntityBase {

  public const STATUSES = ['draft' => 'Draft', 'open' => 'Open', 'closed' => 'Closed'];

  /**
   * {@inheritdoc}
   */
  public static function baseFieldDefinitions(EntityTypeInterface $entity_type): array {
    $fields = parent::baseFieldDefinitions($entity_type);
    $fields['title'] = self::stringField('Title', 255, TRUE);
    $fields['reference'] = self::stringField('Requisition number', 32)->addConstraint('UniqueField');
    $fields['description'] = BaseFieldDefinition::create('string_long')->setLabel('Description');
    $fields['department'] = self::referenceField('Department', 'hr_department');
    $fields['position'] = self::referenceField('Position', 'hr_position');
    $fields['location'] = self::referenceField('Location', 'hr_location');
    $fields['hiring_manager'] = self::referenceField('Hiring manager', 'hr_employee');
    $fields['employment_type'] = self::listField('Employment type', Employee::EMPLOYMENT_TYPES, 'full_time');
    $fields['status'] = self::listField('Status', self::STATUSES, 'draft');
    $fields['openings'] = BaseFieldDefinition::create('integer')
      ->setLabel('Openings')
      ->setDefaultValue(1)
      ->addPropertyConstraints('value', ['Range' => ['min' => 1, 'max' => 100]]);
    $fields['closing_date'] = self::dateField('Closing date');
    $fields['salary_min'] = BaseFieldDefinition::create('decimal')->setLabel('Salary minimum')->setSetting('precision', 12)->setSetting('scale', 2);
    $fields['salary_max'] = BaseFieldDefinition::create('decimal')->setLabel('Salary maximum')->setSetting('precision', 12)->setSetting('scale', 2);
    return $fields;
  }

}
