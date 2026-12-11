<?php

declare(strict_types=1);

namespace Drupal\hrflow_approval\Entity;

use Drupal\Core\Entity\Attribute\ContentEntityType;
use Drupal\Core\Entity\EntityTypeInterface;
use Drupal\Core\Field\BaseFieldDefinition;
use Drupal\Core\StringTranslation\TranslatableMarkup;
use Drupal\hrflow_core\Entity\HrEntityBase;
use Drupal\hrflow_approval\ApprovalAccessControlHandler;
use Drupal\views\EntityViewsData;

/**
 * An approval workflow instance attached to a target entity.
 *
 * The "levels" JSON field holds the ordered approver roles
 * (e.g. ["manager", "hr"]); "current_level" points into it. Every action
 * is appended to the "history" JSON field.
 */
#[ContentEntityType(
  id: 'hr_approval',
  label: new TranslatableMarkup('Approval request'),
  label_collection: new TranslatableMarkup('Approval requests'),
  entity_keys: ['id' => 'id', 'uuid' => 'uuid', 'label' => 'title'],
  handlers: [
    'access' => ApprovalAccessControlHandler::class,
    'views_data' => EntityViewsData::class,
  ],
  base_table: 'hr_approval',
  admin_permission: 'administer hrflow',
)]
final class ApprovalRequest extends HrEntityBase {

  public const TYPES = ['leave' => 'Leave request', 'onboarding' => 'Onboarding', 'hire' => 'Hiring decision'];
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
    $fields['type'] = self::listField('Type', self::TYPES);
    $fields['title'] = self::stringField('Title', 255, TRUE);
    $fields['summary'] = self::stringField('Summary', 512);
    $fields['target_type'] = self::stringField('Target entity type', 64, TRUE);
    $fields['target_id'] = BaseFieldDefinition::create('integer')->setLabel('Target entity id')->setRequired(TRUE);
    $fields['requester'] = self::referenceField('Requester', 'hr_employee');
    $fields['requester_uid'] = self::referenceField('Requesting user', 'user');
    $fields['status'] = self::listField('Status', self::STATUSES, 'pending');
    $fields['levels'] = BaseFieldDefinition::create('string_long')->setLabel('Approval levels (JSON)');
    $fields['current_level'] = BaseFieldDefinition::create('integer')->setLabel('Current level')->setDefaultValue(0);
    $fields['approver'] = self::referenceField('Current approver', 'hr_employee');
    $fields['approver_role'] = self::stringField('Current approver role', 32);
    $fields['assigned'] = BaseFieldDefinition::create('timestamp')->setLabel('Assigned at');
    $fields['history'] = BaseFieldDefinition::create('string_long')->setLabel('History (JSON)');
    $fields['decided'] = BaseFieldDefinition::create('timestamp')->setLabel('Decided at');
    return $fields;
  }

  /**
   * Approval levels, e.g. ['manager', 'hr'].
   */
  public function getLevels(): array {
    return $this->json('levels');
  }

  /**
   * Whether the request still awaits a decision.
   */
  public function isPending(): bool {
    return $this->get('status')->value === 'pending';
  }

}
