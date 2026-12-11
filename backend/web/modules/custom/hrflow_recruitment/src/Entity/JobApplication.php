<?php

declare(strict_types=1);

namespace Drupal\hrflow_recruitment\Entity;

use Drupal\Core\Entity\Attribute\ContentEntityType;
use Drupal\Core\Entity\EntityTypeInterface;
use Drupal\Core\Field\BaseFieldDefinition;
use Drupal\Core\StringTranslation\TranslatableMarkup;
use Drupal\hrflow_core\Entity\HrEntityBase;
use Drupal\hrflow_recruitment\RecruitmentAccessControlHandler;
use Drupal\views\EntityViewsData;

/**
 * Candidate application for a job posting.
 *
 * Candidate details are stored on the application (one candidate per
 * application); a separate candidate entity can be introduced when
 * candidates start applying to several postings.
 */
#[ContentEntityType(
  id: 'hr_job_application',
  label: new TranslatableMarkup('Job application'),
  label_collection: new TranslatableMarkup('Job applications'),
  entity_keys: ['id' => 'id', 'uuid' => 'uuid', 'label' => 'candidate_name'],
  handlers: [
    'access' => RecruitmentAccessControlHandler::class,
    'views_data' => EntityViewsData::class,
  ],
  base_table: 'hr_job_application',
  admin_permission: 'manage recruitment',
)]
final class JobApplication extends HrEntityBase {

  public const STAGES = [
    'applied' => 'Applied',
    'screening' => 'Screening',
    'interview' => 'Interview',
    'offer' => 'Offer',
    'hired' => 'Hired',
    'rejected' => 'Rejected',
  ];

  /**
   * {@inheritdoc}
   */
  public static function baseFieldDefinitions(EntityTypeInterface $entity_type): array {
    $fields = parent::baseFieldDefinitions($entity_type);
    $fields['job'] = self::referenceField('Job posting', 'hr_job_posting', TRUE);
    $fields['candidate_name'] = self::stringField('Candidate name', 128, TRUE);
    $fields['email'] = BaseFieldDefinition::create('email')->setLabel('Email')->setRequired(TRUE);
    $fields['phone'] = self::stringField('Phone', 32);
    $fields['source'] = self::stringField('Source', 64);
    $fields['stage'] = self::listField('Stage', self::STAGES, 'applied');
    $fields['rating'] = BaseFieldDefinition::create('integer')
      ->setLabel('Rating')
      ->addPropertyConstraints('value', ['Range' => ['min' => 0, 'max' => 5]]);
    $fields['interview_at'] = BaseFieldDefinition::create('timestamp')->setLabel('Interview scheduled at');
    $fields['interviewer'] = self::referenceField('Interviewer', 'hr_employee');
    $fields['notes'] = BaseFieldDefinition::create('string_long')->setLabel('Notes');
    $fields['resume'] = self::referenceField('Resume', 'file');
    $fields['stage_history'] = BaseFieldDefinition::create('string_long')->setLabel('Stage history (JSON)');
    $fields['hire_pending'] = BaseFieldDefinition::create('boolean')->setLabel('Hiring approval pending')->setDefaultValue(FALSE);
    return $fields;
  }

}
