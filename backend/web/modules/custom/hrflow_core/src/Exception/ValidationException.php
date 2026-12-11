<?php

declare(strict_types=1);

namespace Drupal\hrflow_core\Exception;

use Drupal\Core\Entity\EntityConstraintViolationListInterface;

/**
 * Validation failure with per-field messages.
 */
final class ValidationException extends HrflowException {

  /**
   * Constructs a ValidationException.
   *
   * @param array<string, string> $fieldErrors
   *   Messages keyed by field name.
   * @param string|null $message
   *   Summary message; defaults to the first field error.
   */
  public function __construct(private readonly array $fieldErrors, ?string $message = NULL) {
    // The first field message doubles as the summary for API clients.
    parent::__construct($message ?? (string) (reset($fieldErrors) ?: 'Validation failed.'), self::VALIDATION);
  }

  /**
   * Messages keyed by field name.
   */
  public function getFieldErrors(): array {
    return $this->fieldErrors;
  }

  /**
   * Throws if the entity violation list is not empty.
   */
  public static function assertValid(EntityConstraintViolationListInterface $violations): void {
    if (!$violations->count()) {
      return;
    }
    $errors = [];
    foreach ($violations as $violation) {
      $path = explode('.', $violation->getPropertyPath())[0] ?: 'form';
      $errors[$path] = strip_tags((string) $violation->getMessage());
    }
    throw new self($errors, reset($errors) ?: 'Validation failed.');
  }

  /**
   * Throws when the error array is not empty.
   */
  public static function throwIf(array $errors): void {
    if ($errors) {
      throw new self($errors, (string) reset($errors));
    }
  }

}
