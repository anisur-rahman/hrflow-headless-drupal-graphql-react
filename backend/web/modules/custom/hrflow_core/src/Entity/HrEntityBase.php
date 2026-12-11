<?php

declare(strict_types=1);

namespace Drupal\hrflow_core\Entity;

use Drupal\Core\Entity\ContentEntityBase;
use Drupal\Core\Entity\EntityTypeInterface;
use Drupal\Core\Field\BaseFieldDefinition;

/**
 * Base class for HRFlow content entities.
 *
 * Adds created/changed timestamps and small typed accessors used by the
 * service layer and GraphQL resolvers.
 */
abstract class HrEntityBase extends ContentEntityBase {

  /**
   * {@inheritdoc}
   */
  public static function baseFieldDefinitions(EntityTypeInterface $entity_type): array {
    $fields = parent::baseFieldDefinitions($entity_type);
    $fields['created'] = BaseFieldDefinition::create('created')
      ->setLabel(t('Created'));
    $fields['changed'] = BaseFieldDefinition::create('changed')
      ->setLabel(t('Changed'));
    return $fields;
  }

  /**
   * Returns a scalar field value.
   */
  public function value(string $field): mixed {
    return $this->get($field)->value;
  }

  /**
   * Returns a referenced entity id or NULL.
   */
  public function targetId(string $field): ?int {
    $id = $this->get($field)->target_id;
    return $id === NULL || $id === '' ? NULL : (int) $id;
  }

  /**
   * Decodes a JSON string field.
   */
  public function json(string $field): array {
    $raw = $this->get($field)->value;
    if (!$raw) {
      return [];
    }
    $decoded = json_decode($raw, TRUE);
    return is_array($decoded) ? $decoded : [];
  }

  /**
   * Encodes and stores a JSON string field.
   */
  public function setJson(string $field, array $value): static {
    $this->set($field, json_encode($value, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
    return $this;
  }

  /**
   * Helper to build a required string base field.
   */
  protected static function stringField(string $label, int $max = 255, bool $required = FALSE): BaseFieldDefinition {
    return BaseFieldDefinition::create('string')
      ->setLabel($label)
      ->setRequired($required)
      ->setSetting('max_length', $max);
  }

  /**
   * Helper to build a list_string base field.
   */
  protected static function listField(string $label, array $allowed, ?string $default = NULL): BaseFieldDefinition {
    $field = BaseFieldDefinition::create('list_string')
      ->setLabel($label)
      ->setRequired(TRUE)
      ->setSetting('allowed_values', $allowed);
    if ($default !== NULL) {
      $field->setDefaultValue($default);
    }
    return $field;
  }

  /**
   * Helper to build an entity reference base field.
   */
  protected static function referenceField(string $label, string $target, bool $required = FALSE): BaseFieldDefinition {
    return BaseFieldDefinition::create('entity_reference')
      ->setLabel($label)
      ->setRequired($required)
      ->setSetting('target_type', $target);
  }

  /**
   * Helper to build a date-only base field.
   */
  protected static function dateField(string $label, bool $required = FALSE): BaseFieldDefinition {
    return BaseFieldDefinition::create('datetime')
      ->setLabel($label)
      ->setRequired($required)
      ->setSetting('datetime_type', 'date');
  }

}
