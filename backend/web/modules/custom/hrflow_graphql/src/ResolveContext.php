<?php

declare(strict_types=1);

namespace Drupal\hrflow_graphql;

use Drupal\Core\Session\AccountInterface;

/**
 * Per-request context shared by all resolvers.
 */
final class ResolveContext {

  public function __construct(
    public readonly AccountInterface $account,
    public readonly EntityBuffer $buffer,
  ) {}

}
