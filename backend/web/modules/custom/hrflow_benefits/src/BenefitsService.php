<?php

declare(strict_types=1);

namespace Drupal\hrflow_benefits;

use Drupal\Component\Datetime\TimeInterface;
use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Database\Connection;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Session\AccountProxyInterface;
use Drupal\hrflow_benefits\Entity\BenefitEnrollment;
use Drupal\hrflow_benefits\Entity\BenefitPlan;
use Drupal\hrflow_core\AuditLogger;
use Drupal\hrflow_core\Exception\HrflowException;
use Drupal\hrflow_core\Exception\ValidationException;
use Drupal\hrflow_employee\Entity\Employee;
use Drupal\hrflow_employee\HrAccess;

/**
 * Eligibility, enrollment windows and enrollment changes.
 */
class BenefitsService {

  public function __construct(
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly AccountProxyInterface $currentUser,
    private readonly HrAccess $hrAccess,
    private readonly ConfigFactoryInterface $configFactory,
    private readonly Connection $database,
    private readonly AuditLogger $auditLogger,
    private readonly TimeInterface $time,
  ) {}

  /**
   * Current enrollment window for an employee.
   *
   * @return array{open: bool, reason: string, start: ?string, end: ?string}
   *   Window details.
   */
  public function enrollmentWindow(Employee $employee): array {
    $config = $this->configFactory->get('hrflow_core.settings');
    $today = date('Y-m-d', $this->time->getRequestTime());
    $start = $config->get('open_enrollment_start');
    $end = $config->get('open_enrollment_end');
    if ($start && $end && $today >= $start && $today <= $end) {
      return ['open' => TRUE, 'reason' => 'Open enrollment', 'start' => $start, 'end' => $end];
    }
    $hire = $employee->get('hire_date')->value;
    $days = (int) $config->get('new_hire_enrollment_days');
    if ($hire) {
      $windowEnd = date('Y-m-d', strtotime($hire . " +$days days"));
      if ($today >= $hire && $today <= $windowEnd) {
        return ['open' => TRUE, 'reason' => 'New hire enrollment', 'start' => $hire, 'end' => $windowEnd];
      }
    }
    return ['open' => FALSE, 'reason' => 'Outside the enrollment period', 'start' => $start, 'end' => $end];
  }

  /**
   * Eligibility check; returns a reason string when not eligible.
   */
  public function ineligibilityReason(BenefitPlan $plan, Employee $employee): ?string {
    if (!$plan->get('active')->value) {
      return 'This plan is not available.';
    }
    $types = array_filter(explode(',', (string) $plan->get('eligible_types')->value));
    if ($types && !in_array($employee->get('employment_type')->value, $types, TRUE)) {
      return 'Your employment type is not eligible for this plan.';
    }
    $minTenure = (int) $plan->get('min_tenure_days')->value;
    if ($minTenure > 0) {
      $tenure = (int) floor(($this->time->getRequestTime() - strtotime((string) $employee->get('hire_date')->value)) / 86400);
      if ($tenure < $minTenure) {
        return sprintf('Eligible after %d days of employment.', $minTenure);
      }
    }
    return NULL;
  }

  /**
   * Enrolls an employee; replaces any active enrollment of the same type.
   *
   * @param \Drupal\hrflow_employee\Entity\Employee $employee
   *   The employee.
   * @param \Drupal\hrflow_benefits\Entity\BenefitPlan $plan
   *   The plan.
   * @param string $coverage
   *   Coverage level key.
   * @param array<int, array{name: string, relationship: string, dateOfBirth: string}> $dependents
   *   Covered dependents.
   */
  public function enroll(Employee $employee, BenefitPlan $plan, string $coverage, array $dependents): BenefitEnrollment {
    $own = $this->hrAccess->employeeIdFor($this->currentUser) === (int) $employee->id();
    $hr = $this->currentUser->hasPermission('manage benefits');
    if (!$own && !$hr) {
      throw HrflowException::forbidden();
    }
    if (!$hr && !$this->enrollmentWindow($employee)['open']) {
      throw new HrflowException('Benefit changes are only possible during open enrollment or within your new hire window.', HrflowException::CONFLICT);
    }
    if ($reason = $this->ineligibilityReason($plan, $employee)) {
      throw new ValidationException(['planId' => $reason]);
    }
    if (!isset(BenefitPlan::COVERAGE[$coverage])) {
      throw new ValidationException(['coverageLevel' => 'Choose a coverage level.']);
    }
    $this->validateDependents($coverage, $dependents);

    $transaction = $this->database->startTransaction();
    try {
      $storage = $this->entityTypeManager->getStorage('hr_benefit_enrollment');
      $today = date('Y-m-d', $this->time->getRequestTime());
      $type = $plan->get('plan_type')->value;
      $existing = $storage->loadByProperties(['employee' => $employee->id(), 'plan_type' => $type, 'status' => 'active']);
      foreach ($existing as $old) {
        $old->set('status', 'terminated');
        $old->set('end_date', $today);
        $old->save();
      }
      /** @var \Drupal\hrflow_benefits\Entity\BenefitEnrollment $enrollment */
      $enrollment = $storage->create([
        'employee' => $employee->id(),
        'plan' => $plan->id(),
        'plan_type' => $type,
        'coverage_level' => $coverage,
        'status' => 'active',
        'effective_date' => $today,
        'monthly_cost' => round((float) $plan->get('employee_cost')->value * BenefitPlan::COVERAGE_MULTIPLIER[$coverage], 2),
      ]);
      $enrollment->setJson('dependents', array_values($dependents));
      ValidationException::assertValid($enrollment->validate());
      $enrollment->save();
      $this->auditLogger->log('benefits.enrolled', $enrollment, sprintf('Enrolled %s in %s', $employee->label(), $plan->label()));
      return $enrollment;
    }
    catch (\Throwable $e) {
      $transaction->rollBack();
      throw $e;
    }
  }

  /**
   * Dependent rules per coverage level.
   */
  private function validateDependents(string $coverage, array $dependents): void {
    $errors = [];
    $relationships = array_column($dependents, 'relationship');
    $spouses = count(array_intersect($relationships, ['spouse', 'partner']));
    $children = count(array_keys($relationships, 'child', TRUE));
    foreach ($dependents as $i => $dependent) {
      if (trim($dependent['name'] ?? '') === '') {
        $errors["dependents.$i.name"] = 'Name is required.';
      }
      if (!in_array($dependent['relationship'] ?? '', ['spouse', 'partner', 'child', 'other'], TRUE)) {
        $errors["dependents.$i.relationship"] = 'Choose a relationship.';
      }
      if (($dependent['relationship'] ?? '') === 'child' && !empty($dependent['dateOfBirth']) && $dependent['dateOfBirth'] < date('Y-m-d', strtotime('-26 years'))) {
        $errors["dependents.$i.dateOfBirth"] = 'Children are covered until age 26.';
      }
    }
    if ($spouses > 1) {
      $errors['dependents'] = 'Only one spouse or partner can be covered.';
    }
    $rule = match ($coverage) {
      'employee_only' => count($dependents) === 0 ? NULL : 'Employee-only coverage cannot include dependents.',
      'employee_spouse' => $spouses === 1 && $children === 0 ? NULL : 'Add exactly one spouse or partner (no children) for this coverage.',
      'employee_children' => $children >= 1 && $spouses === 0 ? NULL : 'Add at least one child (no spouse) for this coverage.',
      'family' => $spouses === 1 && $children >= 1 ? NULL : 'Family coverage requires a spouse/partner and at least one child.',
      default => NULL,
    };
    if ($rule) {
      $errors['coverageLevel'] = $rule;
    }
    ValidationException::throwIf($errors);
  }

}
