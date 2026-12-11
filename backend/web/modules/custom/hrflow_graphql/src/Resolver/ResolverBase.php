<?php

declare(strict_types=1);

namespace Drupal\hrflow_graphql\Resolver;

use Drupal\Core\Entity\ContentEntityInterface;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Entity\Query\QueryInterface;
use Drupal\hrflow_core\Exception\HrflowException;
use Drupal\hrflow_employee\Entity\Employee;
use Drupal\hrflow_employee\HrAccess;
use Drupal\hrflow_graphql\ResolveContext;

/**
 * Shared helpers for resolver providers.
 */
abstract class ResolverBase implements ResolverProviderInterface {

  public const MAX_PAGE_SIZE = 100;

  public function __construct(
    protected readonly EntityTypeManagerInterface $entityTypeManager,
    protected readonly HrAccess $hrAccess,
  ) {}

  /**
   * Loads an entity the viewer may access, or throws NOT_FOUND.
   *
   * Inaccessible records are reported as "not found" so that the API does
   * not reveal whether a record exists.
   */
  protected function loadAccessible(string $entityType, mixed $id, ResolveContext $context, string $label = 'Record', string $operation = 'view'): ContentEntityInterface {
    $entity = is_numeric($id) ? $this->entityTypeManager->getStorage($entityType)->load((int) $id) : NULL;
    if (!$entity instanceof ContentEntityInterface || !$entity->access('view', $context->account)) {
      throw HrflowException::notFound($label);
    }
    if ($operation !== 'view' && !$entity->access($operation, $context->account)) {
      throw HrflowException::forbidden();
    }
    return $entity;
  }

  /**
   * Executes a paginated entity query.
   *
   * @return array{items: \Drupal\Core\Entity\EntityInterface[], total: int, offset: int, limit: int}
   *   Connection array.
   */
  protected function page(string $entityType, QueryInterface $query, array $args): array {
    $offset = max(0, (int) ($args['offset'] ?? 0));
    $limit = max(1, min(self::MAX_PAGE_SIZE, (int) ($args['limit'] ?? 25)));
    $total = (int) (clone $query)->count()->execute();
    $ids = $query->range($offset, $limit)->execute();
    $entities = $this->entityTypeManager->getStorage($entityType)->loadMultiple($ids);
    // Preserve query order.
    $items = array_values(array_filter(array_map(fn($id) => $entities[$id] ?? NULL, $ids)));
    return ['items' => $items, 'total' => $total, 'offset' => $offset, 'limit' => $limit];
  }

  /**
   * Starts an entity query (access is enforced by explicit conditions).
   */
  protected function query(string $entityType): QueryInterface {
    return $this->entityTypeManager->getStorage($entityType)->getQuery()->accessCheck(FALSE);
  }

  /**
   * Applies the viewer's employee visibility to a query on $field.
   */
  protected function scopeToVisible(QueryInterface $query, string $field, ResolveContext $context): QueryInterface {
    $visible = $this->hrAccess->visibleEmployeeIds($context->account);
    if ($visible !== NULL) {
      $query->condition($field, $visible ?: [0], 'IN');
    }
    return $query;
  }

  /**
   * Resolves the employee for an optional id argument (defaults to self).
   */
  protected function targetEmployee(ResolveContext $context, mixed $employeeId): Employee {
    if ($employeeId !== NULL && $employeeId !== '') {
      /** @var \Drupal\hrflow_employee\Entity\Employee */
      return $this->loadAccessible('hr_employee', $employeeId, $context, 'Employee');
    }
    $employee = $this->hrAccess->employeeFor($context->account);
    if (!$employee) {
      throw new HrflowException('Your account is not linked to an employee record.', HrflowException::NOT_FOUND);
    }
    return $employee;
  }

  /**
   * Throws unless the viewer has a permission.
   */
  protected function requirePermission(ResolveContext $context, string ...$permissions): void {
    foreach ($permissions as $permission) {
      if ($context->account->hasPermission($permission)) {
        return;
      }
    }
    throw HrflowException::forbidden();
  }

  /**
   * GraphQL enum name -> stored value.
   */
  protected static function enumIn(?string $value): ?string {
    return $value === NULL ? NULL : strtolower($value);
  }

  /**
   * Timestamp -> ISO 8601.
   */
  protected static function iso(mixed $timestamp): ?string {
    return $timestamp ? date('c', (int) $timestamp) : NULL;
  }

  /**
   * Maps GraphQL input keys to entity field names.
   *
   * @param array $input
   *   GraphQL input object.
   * @param array<string, string> $map
   *   inputKey => field_name.
   * @param string[] $enums
   *   Input keys holding enum values.
   */
  protected static function mapInput(array $input, array $map, array $enums = []): array {
    $values = [];
    foreach ($map as $key => $field) {
      if (array_key_exists($key, $input)) {
        $value = $input[$key];
        $values[$field] = in_array($key, $enums, TRUE) && is_string($value) ? strtolower($value) : $value;
      }
    }
    return $values;
  }

}
