<?php

declare(strict_types=1);

namespace Drupal\hrflow_core\Exception;

/**
 * Business rule violation whose message is safe to show to API clients.
 */
class HrflowException extends \RuntimeException {

  public const FORBIDDEN = 'FORBIDDEN';
  public const NOT_FOUND = 'NOT_FOUND';
  public const BAD_REQUEST = 'BAD_REQUEST';
  public const CONFLICT = 'CONFLICT';
  public const VALIDATION = 'VALIDATION';

  public function __construct(string $message, private readonly string $errorCode = self::BAD_REQUEST) {
    parent::__construct($message);
  }

  /**
   * Machine readable error code.
   */
  public function getErrorCode(): string {
    return $this->errorCode;
  }

  /**
   * Shortcut for access denied errors.
   */
  public static function forbidden(string $message = 'You are not allowed to perform this action.'): static {
    return new static($message, self::FORBIDDEN);
  }

  /**
   * Shortcut for missing records (also used to hide inaccessible records).
   */
  public static function notFound(string $what = 'Record'): static {
    return new static($what . ' not found.', self::NOT_FOUND);
  }

}
