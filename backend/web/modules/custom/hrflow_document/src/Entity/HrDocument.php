<?php

declare(strict_types=1);

namespace Drupal\hrflow_document\Entity;

use Drupal\Core\Entity\Attribute\ContentEntityType;
use Drupal\Core\Entity\EntityTypeInterface;
use Drupal\Core\Entity\RevisionableContentEntityBase;
use Drupal\Core\Entity\RevisionLogEntityTrait;
use Drupal\Core\Entity\RevisionLogInterface;
use Drupal\Core\Field\BaseFieldDefinition;
use Drupal\Core\StringTranslation\TranslatableMarkup;
use Drupal\hrflow_document\DocumentAccessControlHandler;
use Drupal\views\EntityViewsData;

/**
 * HR document (policy or employee file) with revision history.
 *
 * Every file replacement creates a new revision, so earlier versions stay
 * downloadable for authorized users.
 */
#[ContentEntityType(
  id: 'hr_document',
  label: new TranslatableMarkup('HR document'),
  label_collection: new TranslatableMarkup('HR documents'),
  entity_keys: [
    'id' => 'id',
    'uuid' => 'uuid',
    'revision' => 'revision_id',
    'label' => 'title',
  ],
  handlers: [
    'access' => DocumentAccessControlHandler::class,
    'views_data' => EntityViewsData::class,
  ],
  base_table: 'hr_document',
  revision_table: 'hr_document_revision',
  admin_permission: 'manage documents',
  revision_metadata_keys: [
    'revision_user' => 'revision_user',
    'revision_created' => 'revision_created',
    'revision_log_message' => 'revision_log_message',
  ],
)]
final class HrDocument extends RevisionableContentEntityBase implements RevisionLogInterface {

  use RevisionLogEntityTrait;

  public const CATEGORIES = [
    'policy' => 'Policy',
    'contract' => 'Contract',
    'payslip' => 'Payslip',
    'tax' => 'Tax form',
    'certification' => 'Certification',
    'identification' => 'Identification',
    'other' => 'Other',
  ];

  public const ACCESS_LEVELS = [
    'all_employees' => 'All employees',
    'managers' => 'Managers',
    'employee_and_hr' => 'Employee and HR',
    'hr_only' => 'HR only',
  ];

  /**
   * {@inheritdoc}
   */
  public static function baseFieldDefinitions(EntityTypeInterface $entity_type): array {
    $fields = parent::baseFieldDefinitions($entity_type);
    $fields += static::revisionLogBaseFieldDefinitions($entity_type);
    $fields['title'] = BaseFieldDefinition::create('string')->setLabel('Title')->setRequired(TRUE)->setRevisionable(TRUE)->setSetting('max_length', 255);
    $fields['description'] = BaseFieldDefinition::create('string_long')->setLabel('Description')->setRevisionable(TRUE);
    $fields['category'] = BaseFieldDefinition::create('list_string')->setLabel('Category')->setRequired(TRUE)->setSetting('allowed_values', self::CATEGORIES);
    $fields['access_level'] = BaseFieldDefinition::create('list_string')->setLabel('Access level')->setRequired(TRUE)->setRevisionable(TRUE)->setSetting('allowed_values', self::ACCESS_LEVELS)->setDefaultValue('hr_only');
    $fields['employee'] = BaseFieldDefinition::create('entity_reference')->setLabel('Employee')->setSetting('target_type', 'hr_employee');
    $fields['file'] = BaseFieldDefinition::create('entity_reference')->setLabel('File')->setRequired(TRUE)->setRevisionable(TRUE)->setSetting('target_type', 'file');
    $fields['version'] = BaseFieldDefinition::create('integer')->setLabel('Version')->setRevisionable(TRUE)->setDefaultValue(1);
    $fields['uid'] = BaseFieldDefinition::create('entity_reference')->setLabel('Uploaded by')->setSetting('target_type', 'user');
    $fields['created'] = BaseFieldDefinition::create('created')->setLabel('Created');
    $fields['changed'] = BaseFieldDefinition::create('changed')->setLabel('Changed')->setRevisionable(TRUE);
    return $fields;
  }

}
