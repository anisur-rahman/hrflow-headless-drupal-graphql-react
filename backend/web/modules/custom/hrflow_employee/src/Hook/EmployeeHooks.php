<?php

declare(strict_types=1);

namespace Drupal\hrflow_employee\Hook;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Hook\Attribute\Hook;
use Drupal\hrflow_employee\Entity\Employee;

/**
 * Writes employment history entries when key employee fields change.
 */
final class EmployeeHooks {

  public function __construct(private readonly EntityTypeManagerInterface $entityTypeManager) {}

  /**
   * Implements hook_ENTITY_TYPE_insert() for hr_employee.
   */
  #[Hook('hr_employee_insert')]
  public function insert(Employee $employee): void {
    $this->record($employee, 'hire', $employee->get('hire_date')->value, 'Hired', [
      'to_position' => $employee->targetId('position'),
      'to_department' => $employee->targetId('department'),
    ]);
  }

  /**
   * Implements hook_ENTITY_TYPE_update() for hr_employee.
   */
  #[Hook('hr_employee_update')]
  public function update(Employee $employee): void {
    /** @var \Drupal\hrflow_employee\Entity\Employee|null $original */
    $original = $employee->getOriginal();
    if (!$original) {
      return;
    }
    $today = date('Y-m-d');
    $positionChanged = $original->targetId('position') !== $employee->targetId('position');
    $departmentChanged = $original->targetId('department') !== $employee->targetId('department');
    if ($positionChanged || $departmentChanged) {
      $type = $departmentChanged ? 'transfer' : 'promotion';
      $label = $departmentChanged ? 'Transferred' : 'Position changed';
      if ($positionChanged && $employee->get('position')->entity) {
        $label .= ' to ' . $employee->get('position')->entity->label();
      }
      $this->record($employee, $type, $today, $label, [
        'from_position' => $original->targetId('position'),
        'to_position' => $employee->targetId('position'),
        'from_department' => $original->targetId('department'),
        'to_department' => $employee->targetId('department'),
      ]);
    }
    if ($original->targetId('manager') !== $employee->targetId('manager')) {
      $manager = $employee->get('manager')->entity;
      $this->record($employee, 'manager_change', $today, $manager ? 'Now reports to ' . $manager->label() : 'Manager removed');
    }
    if ((float) $original->get('salary')->value !== (float) $employee->get('salary')->value && $original->get('salary')->value !== NULL) {
      // The amount is intentionally not stored in the history description.
      $this->record($employee, 'compensation', $today, 'Compensation updated');
    }
    if ($original->get('status')->value !== $employee->get('status')->value) {
      $status = $employee->get('status')->value;
      $type = $status === 'inactive' ? 'termination' : 'status_change';
      $date = $status === 'inactive' ? ($employee->get('termination_date')->value ?: $today) : $today;
      $this->record($employee, $type, $date, 'Status changed to ' . (Employee::STATUSES[$status] ?? $status));
    }
  }

  /**
   * Creates a history entry.
   */
  private function record(Employee $employee, string $type, ?string $date, string $description, array $extra = []): void {
    $this->entityTypeManager->getStorage('hr_employment_history')->create([
      'employee' => $employee->id(),
      'change_type' => $type,
      'effective_date' => $date ?: date('Y-m-d'),
      'description' => $description,
    ] + array_filter($extra))->save();
  }

}
