<?php

declare(strict_types=1);

namespace Drupal\hrflow_graphql\Resolver;

use Drupal\Core\Database\Connection;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\hrflow_core\Exception\ValidationException;
use Drupal\hrflow_employee\HrAccess;
use Drupal\hrflow_graphql\ResolveContext;
use Drupal\hrflow_recruitment\Entity\JobApplication;
use Drupal\hrflow_recruitment\Entity\JobPosting;
use Drupal\hrflow_recruitment\RecruitmentService;

/**
 * Job postings, applications and pipeline.
 */
final class RecruitmentResolver extends ResolverBase {

  private const JOB_INPUT = [
    'title' => 'title',
    'description' => 'description',
    'departmentId' => 'department',
    'positionId' => 'position',
    'locationId' => 'location',
    'hiringManagerId' => 'hiring_manager',
    'employmentType' => 'employment_type',
    'status' => 'status',
    'openings' => 'openings',
    'closingDate' => 'closing_date',
    'salaryMin' => 'salary_min',
    'salaryMax' => 'salary_max',
  ];

  /**
   * Application counts per job, computed once per request.
   *
   * @var array<int, int>|null
   */
  private ?array $applicationCounts = NULL;

  public function __construct(
    EntityTypeManagerInterface $entityTypeManager,
    HrAccess $hrAccess,
    private readonly RecruitmentService $recruitmentService,
    private readonly Connection $database,
  ) {
    parent::__construct($entityTypeManager, $hrAccess);
  }

  /**
   * {@inheritdoc}
   */
  public function resolvers(): array {
    return [
      'Query' => [
        'jobPostings' => function ($s, array $a, ResolveContext $c) {
          $this->requirePermission($c, 'manage recruitment', 'view job postings');
          $query = $this->query('hr_job_posting')->sort('created', 'DESC')->sort('id', 'DESC');
          if (!$c->account->hasPermission('manage recruitment')) {
            $query->condition('status', 'open');
          }
          elseif (!empty($a['status'])) {
            $query->condition('status', self::enumIn($a['status']));
          }
          if (!empty($a['search'])) {
            $query->condition('title', trim($a['search']), 'CONTAINS');
          }
          return $this->page('hr_job_posting', $query, $a);
        },
        'jobPosting' => fn($s, array $a, ResolveContext $c) => $this->loadAccessible('hr_job_posting', $a['id'], $c, 'Job posting'),
        'jobApplications' => function ($s, array $a, ResolveContext $c) {
          $this->requirePermission($c, 'manage recruitment');
          $query = $this->query('hr_job_application')->sort('created', 'DESC')->sort('id', 'DESC');
          if (!empty($a['jobId'])) {
            $query->condition('job', $a['jobId']);
          }
          if (!empty($a['stage'])) {
            $query->condition('stage', self::enumIn($a['stage']));
          }
          if (!empty($a['search'])) {
            $or = $query->orConditionGroup()
              ->condition('candidate_name', trim($a['search']), 'CONTAINS')
              ->condition('email', trim($a['search']), 'CONTAINS');
            $query->condition($or);
          }
          return $this->page('hr_job_application', $query, $a);
        },
      ],
      'Mutation' => [
        'createJobPosting' => fn($s, array $a) => $this->recruitmentService->saveJob(NULL, $this->jobValues($a['input'], TRUE)),
        'updateJobPosting' => fn($s, array $a, ResolveContext $c) => $this->recruitmentService->saveJob(
          $this->loadAccessible('hr_job_posting', $a['id'], $c, 'Job posting', 'update'),
          $this->jobValues($a['input'], FALSE),
        ),
        'submitApplication' => function ($s, array $a, ResolveContext $c) {
          $input = $a['input'];
          $job = $this->loadAccessible('hr_job_posting', $input['jobId'], $c, 'Job posting');
          return $this->recruitmentService->submitApplication($job, [
            'candidate_name' => trim($input['candidateName']),
            'email' => trim($input['email']),
            'phone' => $input['phone'] ?? NULL,
            'source' => $input['source'] ?? NULL,
            'notes' => $input['notes'] ?? NULL,
            'resume' => $input['resumeFileId'] ?? NULL,
          ]);
        },
        'moveApplicationStage' => fn($s, array $a, ResolveContext $c) => $this->recruitmentService->moveStage(
          $this->loadAccessible('hr_job_application', $a['id'], $c, 'Application', 'update'),
          self::enumIn($a['stage']),
          (string) ($a['note'] ?? ''),
        ),
        'scheduleInterview' => function ($s, array $a, ResolveContext $c) {
          $timestamp = strtotime($a['interviewAt']);
          if ($timestamp === FALSE) {
            throw new ValidationException(['interviewAt' => 'Enter a valid date and time.']);
          }
          return $this->recruitmentService->scheduleInterview(
            $this->loadAccessible('hr_job_application', $a['id'], $c, 'Application', 'update'),
            $timestamp,
            isset($a['interviewerId']) ? (int) $a['interviewerId'] : NULL,
          );
        },
      ],
      'JobPosting' => [
        'openings' => fn(JobPosting $j) => (int) $j->get('openings')->value,
        'applicationCount' => fn(JobPosting $j) => $this->applicationCount((int) $j->id()),
        'createdAt' => fn(JobPosting $j) => self::iso($j->get('created')->value),
      ],
      'JobApplication' => [
        'interviewAt' => fn(JobApplication $a) => self::iso($a->get('interview_at')->value),
        'resumeUrl' => fn(JobApplication $a) => $a->get('resume')->target_id ? '/api/files/' . $a->get('resume')->target_id . '/download' : NULL,
        'hirePending' => fn(JobApplication $a) => (bool) $a->get('hire_pending')->value,
        'history' => fn(JobApplication $a) => array_map(fn($h) => ['stage' => strtoupper($h['stage'])] + $h, $a->json('stage_history')),
        'appliedAt' => fn(JobApplication $a) => self::iso($a->get('created')->value),
      ],
    ];
  }

  /**
   * Maps job input; requires a title on create.
   */
  private function jobValues(array $input, bool $create): array {
    if ($create && empty($input['title'])) {
      throw new ValidationException(['title' => 'Title is required.']);
    }
    return self::mapInput($input, self::JOB_INPUT, ['employmentType', 'status']);
  }

  /**
   * Number of applications for a job (single grouped query per request).
   */
  private function applicationCount(int $jobId): int {
    if ($this->applicationCounts === NULL) {
      $query = $this->database->select('hr_job_application', 'a');
      $query->addField('a', 'job');
      $query->addExpression('COUNT(a.id)', 'total');
      $this->applicationCounts = array_map('intval', $query->groupBy('a.job')->execute()->fetchAllKeyed());
    }
    return $this->applicationCounts[$jobId] ?? 0;
  }

}
