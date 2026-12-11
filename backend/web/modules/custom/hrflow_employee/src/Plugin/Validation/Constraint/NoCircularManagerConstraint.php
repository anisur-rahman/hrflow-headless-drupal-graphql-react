<?php

declare(strict_types=1);

namespace Drupal\hrflow_employee\Plugin\Validation\Constraint;

use Drupal\Core\StringTranslation\TranslatableMarkup;
use Drupal\Core\Validation\Attribute\Constraint;
use Symfony\Component\Validator\Constraint as SymfonyConstraint;

/**
 * Prevents an employee from reporting (indirectly) to themself.
 */
#[Constraint(
  id: 'HrNoCircularManager',
  label: new TranslatableMarkup('No circular manager relationship', [], ['context' => 'Validation']),
)]
final class NoCircularManagerConstraint extends SymfonyConstraint {

  /**
   * Message when an employee is set as their own manager.
   */
  public string $selfMessage = 'An employee cannot be their own manager.';

  /**
   * Message when the assignment would create a cycle.
   */
  public string $cycleMessage = 'This manager assignment would create a circular reporting relationship.';

}
