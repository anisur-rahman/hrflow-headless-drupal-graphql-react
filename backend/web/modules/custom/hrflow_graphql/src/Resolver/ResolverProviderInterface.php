<?php

declare(strict_types=1);

namespace Drupal\hrflow_graphql\Resolver;

/**
 * Supplies field resolvers for part of the schema.
 */
interface ResolverProviderInterface {

  /**
   * Resolver map.
   *
   * @return array<string, array<string, callable>>
   *   Callables keyed by GraphQL type name, then field name. Each callable
   *   receives ($source, array $args, ResolveContext $context, ResolveInfo).
   */
  public function resolvers(): array;

}
