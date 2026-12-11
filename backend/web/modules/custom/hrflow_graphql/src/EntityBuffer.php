<?php

declare(strict_types=1);

namespace Drupal\hrflow_graphql;

use Drupal\Core\Entity\EntityInterface;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Session\AccountInterface;
use GraphQL\Deferred;

/**
 * Batches entity reference loading to avoid N+1 queries.
 *
 * Resolvers return Deferred values; graphql-php resolves all deferreds of a
 * level together, so loading the manager of 25 employees costs one
 * loadMultiple() call instead of 25 separate loads. Access is checked on
 * every returned entity: inaccessible references resolve to NULL.
 */
final class EntityBuffer {

  /**
   * Requested ids by entity type.
   *
   * @var array<string, array<int|string, true>>
   */
  private array $queue = [];

  /**
   * Loaded entities by type and id.
   *
   * @var array<string, array<int|string, \Drupal\Core\Entity\EntityInterface|null>>
   */
  private array $loaded = [];

  public function __construct(
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly AccountInterface $account,
  ) {}

  /**
   * Returns a deferred entity (NULL when missing or not viewable).
   */
  public function load(string $entityType, int|string|null $id): ?Deferred {
    if ($id === NULL || $id === '' || $id === 0 || $id === '0') {
      return NULL;
    }
    if (!isset($this->loaded[$entityType][$id])) {
      $this->queue[$entityType][$id] = TRUE;
    }
    return new Deferred(function () use ($entityType, $id): ?EntityInterface {
      $this->flush($entityType);
      $entity = $this->loaded[$entityType][$id] ?? NULL;
      return $entity && $entity->access('view', $this->account) ? $entity : NULL;
    });
  }

  /**
   * Loads all queued ids of a type in one call.
   */
  private function flush(string $entityType): void {
    if (empty($this->queue[$entityType])) {
      return;
    }
    $ids = array_keys($this->queue[$entityType]);
    unset($this->queue[$entityType]);
    $entities = $this->entityTypeManager->getStorage($entityType)->loadMultiple($ids);
    foreach ($ids as $id) {
      $this->loaded[$entityType][$id] = $entities[$id] ?? NULL;
    }
  }

}
