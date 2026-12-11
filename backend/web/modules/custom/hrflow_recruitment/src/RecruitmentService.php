<?php

declare(strict_types=1);

namespace Drupal\hrflow_recruitment;

use Drupal\Component\Datetime\TimeInterface;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Session\AccountProxyInterface;
use Drupal\file\FileUsage\FileUsageInterface;
use Drupal\hrflow_approval\ApprovalService;
use Drupal\hrflow_core\AuditLogger;
use Drupal\hrflow_core\Exception\HrflowException;
use Drupal\hrflow_core\Exception\ValidationException;
use Drupal\hrflow_employee\HrAccess;
use Drupal\hrflow_recruitment\Entity\JobApplication;
use Drupal\hrflow_recruitment\Entity\JobPosting;

/**
 * Recruitment pipeline rules.
 */
class RecruitmentService {

  /**
   * Allowed pipeline transitions (rejection is allowed from any open stage).
   */
  private const TRANSITIONS = [
    'applied' => ['screening', 'rejected'],
    'screening' => ['interview', 'applied', 'rejected'],
    'interview' => ['offer', 'screening', 'rejected'],
    'offer' => ['hired', 'interview', 'rejected'],
    'hired' => [],
    'rejected' => ['applied'],
  ];

  private const JOB_FIELDS = [
    'title', 'description', 'department', 'position', 'location', 'hiring_manager',
    'employment_type', 'status', 'openings', 'closing_date', 'salary_min', 'salary_max',
  ];

  public function __construct(
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly AccountProxyInterface $currentUser,
    private readonly ApprovalService $approvalService,
    private readonly AuditLogger $auditLogger,
    private readonly HrAccess $hrAccess,
    private readonly FileUsageInterface $fileUsage,
    private readonly TimeInterface $time,
  ) {}

  /**
   * Creates or updates a job posting.
   */
  public function saveJob(?JobPosting $job, array $values): JobPosting {
    $this->assertRecruiter();
    $isNew = $job === NULL;
    if ($isNew) {
      $job = $this->entityTypeManager->getStorage('hr_job_posting')->create([
        'reference' => sprintf('REQ-%s-%04d', date('Y'), random_int(1, 9999)),
      ]);
    }
    foreach (self::JOB_FIELDS as $field) {
      if (array_key_exists($field, $values)) {
        $job->set($field, $values[$field] === '' ? NULL : $values[$field]);
      }
    }
    $min = $job->get('salary_min')->value;
    $max = $job->get('salary_max')->value;
    if ($min !== NULL && $max !== NULL && (float) $min > (float) $max) {
      throw new ValidationException(['salaryMax' => 'Maximum salary must be greater than the minimum.']);
    }
    ValidationException::assertValid($job->validate());
    $job->save();
    $this->auditLogger->log($isNew ? 'job.created' : 'job.updated', $job, ($isNew ? 'Created' : 'Updated') . ' job posting ' . $job->label());
    return $job;
  }

  /**
   * Records a candidate application.
   */
  public function submitApplication(JobPosting $job, array $values): JobApplication {
    $this->assertRecruiter();
    if ($job->get('status')->value !== 'open') {
      throw new HrflowException('Applications can only be added to open job postings.', HrflowException::CONFLICT);
    }
    $duplicate = $this->entityTypeManager->getStorage('hr_job_application')->getQuery()
      ->accessCheck(FALSE)
      ->condition('job', $job->id())
      ->condition('email', $values['email'] ?? '')
      ->count()
      ->execute();
    if ($duplicate) {
      throw new ValidationException(['email' => 'This candidate has already applied for this job.']);
    }
    /** @var \Drupal\hrflow_recruitment\Entity\JobApplication $application */
    $application = $this->entityTypeManager->getStorage('hr_job_application')->create([
      'job' => $job->id(),
      'candidate_name' => $values['candidate_name'] ?? '',
      'email' => $values['email'] ?? '',
      'phone' => $values['phone'] ?? NULL,
      'source' => $values['source'] ?? 'Direct',
      'notes' => $values['notes'] ?? NULL,
      'stage' => 'applied',
    ]);
    if (!empty($values['resume'])) {
      $file = $this->entityTypeManager->getStorage('file')->load($values['resume']);
      if (!$file || (int) $file->getOwnerId() !== (int) $this->currentUser->id() || !str_starts_with($file->getFileUri(), 'private://')) {
        throw new ValidationException(['resumeFileId' => 'Invalid resume upload.']);
      }
      $application->set('resume', $file->id());
    }
    $application->setJson('stage_history', [$this->historyEntry('applied', 'Application received')]);
    ValidationException::assertValid($application->validate());
    $application->save();
    if ($application->get('resume')->entity) {
      $this->fileUsage->add($application->get('resume')->entity, 'hrflow_recruitment', 'hr_job_application', $application->id());
    }
    $this->auditLogger->log('application.created', $application, 'Added candidate to ' . $job->label());
    return $application;
  }

  /**
   * Moves an application through the pipeline.
   *
   * Moving to "hired" starts a hiring approval (HR) instead of changing the
   * stage immediately.
   */
  public function moveStage(JobApplication $application, string $stage, string $note = ''): JobApplication {
    $this->assertRecruiter();
    $current = $application->get('stage')->value;
    if (!isset(JobApplication::STAGES[$stage])) {
      throw new ValidationException(['stage' => 'Unknown stage.']);
    }
    if ($stage === $current) {
      return $application;
    }
    if (!in_array($stage, self::TRANSITIONS[$current] ?? [], TRUE)) {
      throw new HrflowException(sprintf('Cannot move a candidate from %s to %s.', JobApplication::STAGES[$current], JobApplication::STAGES[$stage]), HrflowException::CONFLICT);
    }
    if ($application->get('hire_pending')->value) {
      throw new HrflowException('A hiring decision is pending approval.', HrflowException::CONFLICT);
    }
    if ($stage === 'hired') {
      $application->set('hire_pending', TRUE);
      $this->appendHistory($application, 'offer', 'Hiring approval requested' . ($note ? ': ' . $note : ''));
      $application->save();
      $job = $application->get('job')->entity;
      $this->approvalService->start('hire', 'hr_job_application', (int) $application->id(), $this->hrAccess->employeeFor($this->currentUser), ['hr'], 'Hire ' . $application->label() . ' as ' . $job?->label(), $note);
      return $application;
    }
    $application->set('stage', $stage);
    $this->appendHistory($application, $stage, $note);
    $application->save();
    $this->auditLogger->log('application.stage', $application, sprintf('Moved candidate to %s', JobApplication::STAGES[$stage]));
    return $application;
  }

  /**
   * Schedules an interview.
   */
  public function scheduleInterview(JobApplication $application, int $timestamp, ?int $interviewerId): JobApplication {
    $this->assertRecruiter();
    if ($timestamp < $this->time->getRequestTime()) {
      throw new ValidationException(['interviewAt' => 'Interview must be scheduled in the future.']);
    }
    $application->set('interview_at', $timestamp);
    $application->set('interviewer', $interviewerId);
    if ($application->get('stage')->value === 'screening') {
      $application->set('stage', 'interview');
    }
    $this->appendHistory($application, $application->get('stage')->value, 'Interview scheduled for ' . date('Y-m-d H:i', $timestamp));
    $application->save();
    return $application;
  }

  /**
   * Applies the final hiring decision (event subscriber).
   */
  public function applyHireDecision(JobApplication $application, bool $approved, string $comment): void {
    $application->set('hire_pending', FALSE);
    if ($approved) {
      $application->set('stage', 'hired');
    }
    $this->appendHistory($application, $application->get('stage')->value, ($approved ? 'Hire approved' : 'Hire not approved') . ($comment ? ': ' . $comment : ''));
    $application->save();
  }

  /**
   * Adds a stage history entry.
   */
  private function appendHistory(JobApplication $application, string $stage, string $note): void {
    $history = $application->json('stage_history');
    $history[] = $this->historyEntry($stage, $note);
    $application->setJson('stage_history', $history);
  }

  /**
   * Builds a stage history entry.
   */
  private function historyEntry(string $stage, string $note): array {
    return [
      'stage' => $stage,
      'note' => mb_substr($note, 0, 500),
      'by' => $this->currentUser->getDisplayName(),
      'at' => date('c', $this->time->getRequestTime()),
    ];
  }

  /**
   * Throws unless the user is a recruiter.
   */
  private function assertRecruiter(): void {
    if (!$this->currentUser->hasPermission('manage recruitment')) {
      throw HrflowException::forbidden();
    }
  }

}
