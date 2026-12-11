<?php

declare(strict_types=1);

namespace Drupal\hrflow_graphql;

use Drupal\Core\Cache\CacheBackendInterface;
use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Entity\ContentEntityInterface;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Session\AccountProxyInterface;
use Drupal\Core\Site\Settings;
use Drupal\hrflow_core\Exception\HrflowException;
use Drupal\hrflow_core\Exception\ValidationException;
use GraphQL\Error\Error;
use GraphQL\Executor\ExecutionResult;
use GraphQL\GraphQL;
use GraphQL\Language\AST\DocumentNode;
use GraphQL\Language\Parser;
use GraphQL\Type\Definition\EnumType;
use GraphQL\Type\Definition\ResolveInfo;
use GraphQL\Type\Definition\Type;
use GraphQL\Type\Schema;
use GraphQL\Utils\AST;
use GraphQL\Utils\BuildSchema;
use GraphQL\Validator\DocumentValidator;
use GraphQL\Validator\Rules\DisableIntrospection;
use GraphQL\Validator\Rules\QueryDepth;
use Psr\Log\LoggerInterface;

/**
 * Builds the schema from SDL and executes operations.
 *
 * Responsibilities:
 * - Schema-first: graphql/schema.graphqls is the contract (also used by
 *   the React app's GraphQL Code Generator).
 * - Central authentication guard for root fields.
 * - Default field resolution for entities with field-level access checks.
 * - Depth/complexity limits, introspection toggle and safe error output.
 */
class GraphqlServer {

  /**
   * Root fields that anonymous users may call.
   */
  private const PUBLIC_FIELDS = ['Query.viewer'];

  /**
   * Resolver map merged from all providers.
   *
   * @var array<string, array<string, callable>>
   */
  private array $map = [];

  /**
   * The executable schema (built lazily).
   */
  private ?Schema $schema = NULL;

  /**
   * Constructs the GraphQL server.
   *
   * @param iterable<\Drupal\hrflow_graphql\Resolver\ResolverProviderInterface> $providers
   *   Resolver providers (service tag hrflow_graphql.resolver).
   * @param \Drupal\Core\Session\AccountProxyInterface $currentUser
   *   The current user.
   * @param \Drupal\Core\Entity\EntityTypeManagerInterface $entityTypeManager
   *   The entity type manager.
   * @param \Drupal\Core\Config\ConfigFactoryInterface $configFactory
   *   The config factory.
   * @param \Psr\Log\LoggerInterface $logger
   *   The HRFlow logger.
   * @param \Drupal\Core\Cache\CacheBackendInterface $cache
   *   Cache for the parsed schema AST.
   */
  public function __construct(
    iterable $providers,
    private readonly AccountProxyInterface $currentUser,
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly ConfigFactoryInterface $configFactory,
    private readonly LoggerInterface $logger,
    private readonly CacheBackendInterface $cache,
  ) {
    foreach ($providers as $provider) {
      foreach ($provider->resolvers() as $type => $fields) {
        $this->map[$type] = ($this->map[$type] ?? []) + $fields;
      }
    }
  }

  /**
   * Path of the SDL file.
   */
  public static function schemaPath(): string {
    return dirname(__DIR__) . '/graphql/schema.graphqls';
  }

  /**
   * Returns the executable schema.
   */
  public function schema(): Schema {
    if ($this->schema) {
      return $this->schema;
    }
    $this->schema = BuildSchema::build($this->document(), function (array $config): array {
      $type = $config['name'];
      if (in_array($type, ['Query', 'Mutation'], TRUE)) {
        $config['fields'] = $this->decorateRootFields($type, $config['fields']);
      }
      $config['resolveField'] = fn($source, array $args, ResolveContext $context, ResolveInfo $info) => $this->resolveField($type, $source, $args, $context, $info);
      return $config;
    });
    return $this->schema;
  }

  /**
   * Executes an operation for the current user.
   */
  public function execute(string $query, ?array $variables = NULL, ?string $operationName = NULL): ExecutionResult {
    $config = $this->configFactory->get('hrflow_core.settings');
    $rules = DocumentValidator::allRules();
    $rules[QueryDepth::class] = new QueryDepth((int) ($config->get('max_query_depth') ?: 10));
    if (Settings::get('hrflow_environment', 'development') === 'production') {
      $rules[DisableIntrospection::class] = new DisableIntrospection(DisableIntrospection::ENABLED);
    }
    $context = new ResolveContext($this->currentUser, new EntityBuffer($this->entityTypeManager, $this->currentUser));
    // Complexity is computed for the operation being executed only.
    $options = ['maxQueryComplexity' => (int) ($config->get('max_query_complexity') ?: 2000)];
    $result = GraphQL::executeQuery($this->schema(), $query, NULL, $context, $variables, $operationName, NULL, $rules, $options);
    return $result->setErrorFormatter(fn(\Throwable $error) => $this->formatError($error instanceof Error ? $error : new Error($error->getMessage(), previous: $error)));
  }

  /**
   * Parses the SDL, caching the AST.
   */
  private function document(): DocumentNode {
    $path = self::schemaPath();
    $cid = 'hrflow_graphql:ast:' . filemtime($path);
    if ($cached = $this->cache->get($cid)) {
      $document = AST::fromArray($cached->data);
      assert($document instanceof DocumentNode);
      return $document;
    }
    $document = Parser::parse((string) file_get_contents($path), ['noLocation' => TRUE]);
    $this->cache->set($cid, AST::toArray($document));
    return $document;
  }

  /**
   * Adds the authentication guard and list complexity to root fields.
   */
  private function decorateRootFields(string $type, callable|array $fields): callable {
    return function () use ($type, $fields): array {
      $fields = is_callable($fields) ? $fields() : $fields;
      foreach ($fields as $name => &$field) {
        $public = in_array("$type.$name", self::PUBLIC_FIELDS, TRUE);
        $field['guard'] = !$public;
        // Lists cost proportionally to the requested page size.
        $field['complexity'] = static function (int $childComplexity, array $args): int {
          $limit = isset($args['limit']) ? max(1, min(100, (int) $args['limit'])) : 1;
          return 1 + $childComplexity * (int) ceil($limit / 5);
        };
      }
      return $fields;
    };
  }

  /**
   * Resolves a field via the map or the default strategy.
   */
  private function resolveField(string $type, mixed $source, array $args, ResolveContext $context, ResolveInfo $info): mixed {
    if (($type === 'Query' || $type === 'Mutation') && ($info->fieldDefinition->config['guard'] ?? TRUE)) {
      if ($context->account->isAnonymous()) {
        throw new HrflowException('Authentication required.', 'UNAUTHENTICATED');
      }
      if (!$context->account->hasPermission('access hrflow api')) {
        throw HrflowException::forbidden('Your account cannot access HRFlow.');
      }
    }
    $resolver = $this->map[$type][$info->fieldName] ?? NULL;
    if ($resolver) {
      return $resolver($source, $args, $context, $info);
    }
    if (is_array($source)) {
      return $this->normalizeEnum($source[$info->fieldName] ?? NULL, $info);
    }
    if ($source instanceof ContentEntityInterface) {
      return $this->resolveEntityField($source, $info, $context);
    }
    return NULL;
  }

  /**
   * Default entity field resolution (camelCase -> snake_case).
   *
   * Applies field-level access: a field the viewer may not see resolves to
   * NULL. References are loaded through the batching buffer.
   */
  private function resolveEntityField(ContentEntityInterface $entity, ResolveInfo $info, ResolveContext $context): mixed {
    if ($info->fieldName === 'id') {
      return (string) $entity->id();
    }
    $name = strtolower(preg_replace('/(?<!^)[A-Z]/', '_$0', $info->fieldName));
    $refName = preg_replace('/_id$/', '', $name);
    foreach ([$name, $refName] as $candidate) {
      if (!$entity->hasField($candidate)) {
        continue;
      }
      $items = $entity->get($candidate);
      if (!$items->access('view', $context->account)) {
        return NULL;
      }
      $definition = $items->getFieldDefinition();
      $fieldType = $definition->getType();
      if ($fieldType === 'entity_reference') {
        if ($candidate !== $name || str_ends_with($info->fieldName, 'Id')) {
          return $items->target_id === NULL ? NULL : (string) $items->target_id;
        }
        return $context->buffer->load($definition->getSetting('target_type'), $items->target_id);
      }
      $value = $items->value;
      if ($value === NULL) {
        return NULL;
      }
      return match ($fieldType) {
        'created', 'changed', 'timestamp' => date('c', (int) $value),
        'decimal', 'float' => (float) $value,
        'integer' => (int) $value,
        'boolean' => (bool) $value,
        default => $this->normalizeEnum($value, $info),
      };
    }
    return NULL;
  }

  /**
   * Converts internal lowercase values to GraphQL enum names.
   */
  private function normalizeEnum(mixed $value, ResolveInfo $info): mixed {
    $type = Type::getNullableType($info->returnType);
    if ($value !== NULL && $type instanceof EnumType && is_string($value)) {
      return strtoupper($value);
    }
    return $value;
  }

  /**
   * Converts errors to client-safe output.
   */
  private function formatError(Error $error): array {
    $previous = $error->getPrevious();
    $formatted = [
      'message' => $error->getMessage(),
      'path' => $error->getPath(),
      'extensions' => ['code' => 'BAD_REQUEST'],
    ];
    if ($locations = $error->getLocations()) {
      $formatted['locations'] = array_map(fn($l) => $l->toSerializableArray(), $locations);
    }
    if ($previous instanceof HrflowException) {
      $formatted['message'] = $previous->getMessage();
      $formatted['extensions']['code'] = $previous->getErrorCode();
      if ($previous instanceof ValidationException) {
        $formatted['extensions']['fieldErrors'] = $previous->getFieldErrors();
      }
    }
    elseif ($previous !== NULL) {
      // Unexpected failure: log details, return a generic message.
      $this->logger->error('GraphQL resolver error: @message in @file:@line', [
        '@message' => $previous->getMessage(),
        '@file' => $previous->getFile(),
        '@line' => $previous->getLine(),
      ]);
      $formatted['message'] = 'Internal server error.';
      $formatted['extensions']['code'] = 'INTERNAL_SERVER_ERROR';
    }
    return array_filter($formatted, fn($v) => $v !== NULL);
  }

}
