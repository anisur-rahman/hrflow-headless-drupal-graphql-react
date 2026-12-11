<?php

declare(strict_types=1);

namespace Drupal\hrflow_onboarding;

use Drupal\Component\Datetime\TimeInterface;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Session\AccountProxyInterface;
use Drupal\file\FileUsage\FileUsageInterface;
use Drupal\hrflow_approval\ApprovalService;
use Drupal\hrflow_core\AuditLogger;
use Drupal\hrflow_core\Exception\HrflowException;
use Drupal\hrflow_core\Exception\ValidationException;
use Drupal\hrflow_core\Notifier;
use Drupal\hrflow_employee\Entity\Employee;
use Drupal\hrflow_employee\HrAccess;
use Drupal\hrflow_onboarding\Entity\OnboardingApplication;

/**
 * Onboarding wizard workflow.
 */
class OnboardingService {

  public function __construct(
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly AccountProxyInterface $currentUser,
    private readonly HrAccess $hrAccess,
    private readonly OnboardingValidator $validator,
    private readonly ApprovalService $approvalService,
    private readonly AuditLogger $auditLogger,
    private readonly Notifier $notifier,
    private readonly FileUsageInterface $fileUsage,
    private readonly TimeInterface $time,
  ) {}

  /**
   * Starts (or returns the open) onboarding application for an employee.
   */
  public function start(Employee $employee): OnboardingApplication {
    $own = $this->hrAccess->employeeIdFor($this->currentUser) === (int) $employee->id();
    if (!$own && !$this->currentUser->hasPermission('manage onboarding')) {
      throw HrflowException::forbidden();
    }
    $storage = $this->entityTypeManager->getStorage('hr_onboarding');
    $existing = $storage->getQuery()
      ->accessCheck(FALSE)
      ->condition('employee', $employee->id())
      ->condition('status', ['draft', 'submitted'], 'IN')
      ->range(0, 1)
      ->execute();
    if ($existing) {
      return $storage->load(reset($existing));
    }
    /** @var \Drupal\hrflow_onboarding\Entity\OnboardingApplication $application */
    $application = $storage->create([
      'tracking_number' => sprintf('ONB-%s-%06d', date('Y'), random_int(1, 999999)),
      'employee' => $employee->id(),
      'status' => 'draft',
      'current_step' => 1,
    ]);
    // Pre-fill known data so the new hire only confirms it.
    $application->setJson('data', [
      1 => ['firstName' => $employee->get('first_name')->value, 'lastName' => $employee->get('last_name')->value],
      2 => ['email' => $employee->get('email')->value],
      3 => [
        'departmentId' => (string) ($employee->get('department')->target_id ?? ''),
        'positionId' => (string) ($employee->get('position')->target_id ?? ''),
        'locationId' => (string) ($employee->get('location')->target_id ?? ''),
        'startDate' => $employee->get('hire_date')->value,
        'employmentType' => $employee->get('employment_type')->value,
      ],
    ]);
    $application->save();
    if (!$own && ($uid = (int) $employee->get('user_id')->target_id)) {
      $this->notifier->notify($uid, 'Welcome! Please complete your onboarding (' . $application->label() . ').', '/onboarding/' . $application->id());
    }
    $this->auditLogger->log('onboarding.started', $application, 'Started onboarding ' . $application->label());
    return $application;
  }

  /**
   * Saves one step (autosave / save and resume).
   *
   * @param \Drupal\hrflow_onboarding\Entity\OnboardingApplication $application
   *   The application.
   * @param int $step
   *   Step number (1-10).
   * @param array $stepData
   *   The step's form values.
   * @param bool $validate
   *   TRUE when the user presses "Next" (step must be valid); FALSE for
   *   autosave of partial input.
   */
  public function saveDraft(OnboardingApplication $application, int $step, array $stepData, bool $validate): OnboardingApplication {
    $this->assertEditable($application);
    if ($step < 1 || $step > OnboardingApplication::STEPS) {
      throw new ValidationException(['step' => 'Invalid step.']);
    }
    $data = $application->json('data');
    $data[$step] = $stepData;
    $completed = $application->completedSteps();
    if ($validate) {
      ValidationException::throwIf($this->validator->validateStep($step, $stepData, $data));
      $completed = array_values(array_unique([...$completed, $step]));
      sort($completed);
      $application->set('current_step', min(OnboardingApplication::STEPS, $step + 1));
    }
    else {
      $completed = array_values(array_diff($completed, [$step]));
      $application->set('current_step', $step);
    }
    $application->setJson('data', $data);
    $application->set('completed_steps', implode(',', $completed));
    $application->save();
    return $application;
  }

  /**
   * Final submission: re-validates every step and starts the approval.
   */
  public function submit(OnboardingApplication $application): OnboardingApplication {
    $this->assertEditable($application);
    $data = $application->json('data');
    $errors = [];
    for ($step = 1; $step <= 9; $step++) {
      foreach ($this->validator->validateStep($step, $data[$step] ?? [], $data) as $field => $message) {
        $errors["step$step.$field"] = "Step $step: $message";
      }
    }
    ValidationException::throwIf($errors);
    foreach (['identificationFileId', 'taxFormFileId'] as $key) {
      $file = $this->entityTypeManager->getStorage('file')->load($data[8][$key] ?? 0);
      if (!$file) {
        throw new ValidationException(["step8.$key" => 'Step 8: uploaded document is missing.']);
      }
      $this->fileUsage->add($file, 'hrflow_onboarding', 'hr_onboarding', $application->id());
    }
    $application->set('status', 'submitted');
    $application->set('submitted', $this->time->getRequestTime());
    $application->set('current_step', OnboardingApplication::STEPS);
    $application->save();
    $employee = $application->get('employee')->entity;
    $this->approvalService->start('onboarding', 'hr_onboarding', (int) $application->id(), $employee, ['manager', 'hr'], 'Onboarding ' . $application->label() . ' – ' . $employee?->label(), 'Ten-step onboarding submitted for review.');
    $this->auditLogger->log('onboarding.submitted', $application, 'Submitted onboarding ' . $application->label());
    return $application;
  }

  /**
   * Applies the final approval decision.
   */
  public function applyDecision(OnboardingApplication $application, bool $approved): void {
    $application->set('status', $approved ? 'approved' : 'rejected');
    $application->save();
    if ($approved && ($employee = $application->get('employee')->entity)) {
      $contact = $application->json('data')[2] ?? [];
      if (!empty($contact['phone'])) {
        $employee->set('phone', $contact['phone']);
        $employee->save();
      }
    }
  }

  /**
   * Throws unless the application is a draft the user may edit.
   *
   * A rejected application is reopened as a draft when edited again.
   */
  private function assertEditable(OnboardingApplication $application): void {
    $own = $this->hrAccess->employeeIdFor($this->currentUser) === (int) $application->get('employee')->target_id;
    if (!$own && !$this->currentUser->hasPermission('manage onboarding')) {
      throw HrflowException::forbidden();
    }
    $status = $application->get('status')->value;
    if ($status === 'rejected') {
      $application->set('status', 'draft');
      return;
    }
    if ($status !== 'draft') {
      throw new HrflowException('This onboarding application has already been submitted.', HrflowException::CONFLICT);
    }
  }

}
