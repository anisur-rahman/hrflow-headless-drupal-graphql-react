<?php

declare(strict_types=1);

namespace Drupal\hrflow_employee\Entity;

use Drupal\Core\Entity\Attribute\ContentEntityType;
use Drupal\Core\Entity\EntityTypeInterface;
use Drupal\Core\Field\BaseFieldDefinition;
use Drupal\Core\StringTranslation\TranslatableMarkup;
use Drupal\hrflow_core\Entity\HrEntityBase;
use Drupal\hrflow_employee\Access\EmployeeAccessControlHandler;
use Drupal\views\EntityViewsData;

/**
 * Employee record.
 *
 * Linked to an optional Drupal user account (the login) and to the
 * organization through department, position, location and manager.
 */
#[ContentEntityType(
  id: 'hr_employee',
  label: new TranslatableMarkup('Employee'),
  label_collection: new TranslatableMarkup('Employees'),
  entity_keys: ['id' => 'id', 'uuid' => 'uuid', 'label' => 'last_name'],
  handlers: [
    'access' => EmployeeAccessControlHandler::class,
    'views_data' => EntityViewsData::class,
  ],
  base_table: 'hr_employee',
  admin_permission: 'manage employees',
)]
final class Employee extends HrEntityBase {

  public const STATUSES = ['active' => 'Active', 'on_leave' => 'On leave', 'inactive' => 'Inactive'];
  public const EMPLOYMENT_TYPES = [
    'full_time' => 'Full time',
    'part_time' => 'Part time',
    'contractor' => 'Contractor',
    'intern' => 'Intern',
  ];

  /**
   * Fields only visible to the employee themself and HR.
   */
  public const SENSITIVE_FIELDS = ['salary', 'date_of_birth', 'gender', 'phone'];

  /**
   * {@inheritdoc}
   */
  public static function baseFieldDefinitions(EntityTypeInterface $entity_type): array {
    $fields = parent::baseFieldDefinitions($entity_type);
    $fields['employee_number'] = self::stringField('Employee number', 16, TRUE)->addConstraint('UniqueField');
    $fields['first_name'] = self::stringField('First name', 64, TRUE);
    $fields['last_name'] = self::stringField('Last name', 64, TRUE);
    $fields['email'] = BaseFieldDefinition::create('email')
      ->setLabel('Work email')
      ->setRequired(TRUE)
      ->addConstraint('UniqueField');
    $fields['phone'] = self::stringField('Phone', 32);
    $fields['date_of_birth'] = self::dateField('Date of birth');
    $fields['gender'] = self::stringField('Gender', 32);
    $fields['hire_date'] = self::dateField('Hire date', TRUE);
    $fields['termination_date'] = self::dateField('Termination date');
    $fields['employment_type'] = self::listField('Employment type', self::EMPLOYMENT_TYPES, 'full_time');
    $fields['status'] = self::listField('Status', self::STATUSES, 'active');
    $fields['department'] = self::referenceField('Department', 'hr_department');
    $fields['position'] = self::referenceField('Position', 'hr_position');
    $fields['location'] = self::referenceField('Office location', 'hr_location');
    $fields['manager'] = self::referenceField('Manager', 'hr_employee')
      ->addConstraint('HrNoCircularManager');
    $fields['user_id'] = self::referenceField('User account', 'user')->addConstraint('UniqueField');
    $fields['salary'] = BaseFieldDefinition::create('decimal')
      ->setLabel('Annual salary')
      ->setSetting('precision', 12)
      ->setSetting('scale', 2);
    return $fields;
  }

  /**
   * Full display name.
   */
  public function getFullName(): string {
    return trim($this->get('first_name')->value . ' ' . $this->get('last_name')->value);
  }

  /**
   * {@inheritdoc}
   */
  public function label(): string {
    return $this->getFullName();
  }

}
