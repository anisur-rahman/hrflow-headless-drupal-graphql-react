<?php

declare(strict_types=1);

namespace Drupal\hrflow_employee\Plugin\Validation\Constraint;

use Drupal\Core\DependencyInjection\ContainerInjectionInterface;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\Validator\Constraint;
use Symfony\Component\Validator\ConstraintValidator;

/**
 * Walks up the manager chain looking for the employee being saved.
 */
final class NoCircularManagerConstraintValidator extends ConstraintValidator implements ContainerInjectionInterface {

  public function __construct(private readonly EntityTypeManagerInterface $entityTypeManager) {}

  /**
   * {@inheritdoc}
   */
  public static function create(ContainerInterface $container): static {
    return new static($container->get('entity_type.manager'));
  }

  /**
   * {@inheritdoc}
   */
  public function validate(mixed $items, Constraint $constraint): void {
    assert($constraint instanceof NoCircularManagerConstraint);
    /** @var \Drupal\Core\Field\FieldItemListInterface $items */
    $managerId = (int) $items->target_id;
    $employee = $items->getEntity();
    if (!$managerId || $employee->isNew()) {
      return;
    }
    $selfId = (int) $employee->id();
    if ($managerId === $selfId) {
      $this->context->addViolation($constraint->selfMessage);
      return;
    }
    $storage = $this->entityTypeManager->getStorage('hr_employee');
    $seen = [];
    $current = $managerId;
    while ($current && !isset($seen[$current])) {
      if ($current === $selfId) {
        $this->context->addViolation($constraint->cycleMessage);
        return;
      }
      $seen[$current] = TRUE;
      $manager = $storage->load($current);
      $current = $manager ? (int) $manager->get('manager')->target_id : 0;
    }
  }

}
