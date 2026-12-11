<?php

declare(strict_types=1);

namespace Drupal\hrflow_core\Entity;

use Drupal\Core\Entity\Attribute\ContentEntityType;
use Drupal\Core\Entity\EntityTypeInterface;
use Drupal\Core\Field\BaseFieldDefinition;
use Drupal\Core\StringTranslation\TranslatableMarkup;
use Drupal\hrflow_core\Access\AuditLogAccessControlHandler;
use Drupal\views\EntityViewsData;

/**
 * Append-only audit trail entry.
 */
#[ContentEntityType(
  id: 'hr_audit_log',
  label: new TranslatableMarkup('Audit log entry'),
  label_collection: new TranslatableMarkup('Audit log'),
  entity_keys: [
    'id' => 'id',
    'uuid' => 'uuid',
    'label' => 'action',
  ],
  handlers: [
    'access' => AuditLogAccessControlHandler::class,
    'views_data' => EntityViewsData::class,
  ],
  base_table: 'hr_audit_log',
  admin_permission: 'administer hrflow',
)]
final class AuditLog extends HrEntityBase {

  /**
   * {@inheritdoc}
   */
  public static function baseFieldDefinitions(EntityTypeInterface $entity_type): array {
    $fields = parent::baseFieldDefinitions($entity_type);
    unset($fields['changed']);
    $fields['uid'] = self::referenceField('Actor', 'user');
    $fields['action'] = self::stringField('Action', 64, TRUE);
    $fields['target_type'] = self::stringField('Target type', 64);
    $fields['target_id'] = self::stringField('Target id', 64);
    $fields['message'] = self::stringField('Message', 512);
    $fields['details'] = BaseFieldDefinition::create('string_long')->setLabel('Details (JSON)');
    $fields['ip'] = self::stringField('IP address', 64);
    return $fields;
  }

}
