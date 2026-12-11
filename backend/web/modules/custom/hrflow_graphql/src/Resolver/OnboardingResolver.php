<?php

declare(strict_types=1);

namespace Drupal\hrflow_graphql\Resolver;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\hrflow_approval\ApprovalService;
use Drupal\hrflow_core\Exception\HrflowException;
use Drupal\hrflow_core\Exception\ValidationException;
use Drupal\hrflow_employee\HrAccess;
use Drupal\hrflow_graphql\ResolveContext;
use Drupal\hrflow_onboarding\Entity\OnboardingApplication;
use Drupal\hrflow_onboarding\OnboardingService;

/**
 * Onboarding wizard.
 */
final class OnboardingResolver extends ResolverBase {

  public function __construct(
    EntityTypeManagerInterface $entityTypeManager,
    HrAccess $hrAccess,
    private readonly OnboardingService $onboardingService,
    private readonly ApprovalService $approvalService,
  ) {
    parent::__construct($entityTypeManager, $hrAccess);
  }

  /**
   * {@inheritdoc}
   */
  public function resolvers(): array {
    return [
      'Query' => [
        'onboardingApplications' => function ($s, array $a, ResolveContext $c) {
          $query = $this->query('hr_onboarding')->sort('changed', 'DESC')->sort('id', 'DESC');
          if (!$c->account->hasPermission('manage onboarding')) {
            $me = $this->hrAccess->employeeIdFor($c->account);
            $visible = $me ? [$me, ...$this->hrAccess->reportIds($me)] : [0];
            $query->condition('employee', $visible, 'IN');
          }
          if (!empty($a['status'])) {
            $query->condition('status', self::enumIn($a['status']));
          }
          return $this->page('hr_onboarding', $query, $a);
        },
        'onboardingProgress' => function ($s, array $a, ResolveContext $c) {
          if (!empty($a['id'])) {
            return $this->loadAccessible('hr_onboarding', $a['id'], $c, 'Onboarding application');
          }
          $me = $this->hrAccess->employeeIdFor($c->account);
          if (!$me) {
            return NULL;
          }
          $ids = $this->query('hr_onboarding')->condition('employee', $me)->sort('id', 'DESC')->range(0, 1)->execute();
          return $ids ? $this->entityTypeManager->getStorage('hr_onboarding')->load(reset($ids)) : NULL;
        },
      ],
      'Mutation' => [
        'startOnboarding' => fn($s, array $a, ResolveContext $c) => $this->onboardingService->start($this->targetEmployee($c, $a['employeeId'] ?? NULL)),
        'saveOnboardingDraft' => function ($s, array $a, ResolveContext $c) {
          $application = $this->loadAccessible('hr_onboarding', $a['id'], $c, 'Onboarding application');
          if (strlen($a['data']) > 50_000) {
            throw new ValidationException(['data' => 'Step data is too large.']);
          }
          $data = json_decode($a['data'], TRUE);
          if (!is_array($data)) {
            throw new HrflowException('Step data must be a JSON object.', HrflowException::BAD_REQUEST);
          }
          return $this->onboardingService->saveDraft($application, (int) $a['step'], $data, (bool) ($a['validate'] ?? FALSE));
        },
        'submitOnboarding' => fn($s, array $a, ResolveContext $c) => $this->onboardingService->submit($this->loadAccessible('hr_onboarding', $a['id'], $c, 'Onboarding application')),
      ],
      'OnboardingApplication' => [
        'currentStep' => fn(OnboardingApplication $o) => (int) $o->get('current_step')->value,
        'completedSteps' => fn(OnboardingApplication $o) => $o->completedSteps(),
        'progress' => function (OnboardingApplication $o) {
          if (in_array($o->get('status')->value, ['submitted', 'approved'], TRUE)) {
            return 100;
          }
          return (int) round(count($o->completedSteps()) / OnboardingApplication::STEPS * 100);
        },
        'data' => fn(OnboardingApplication $o) => json_encode((object) $o->json('data')),
        'submittedAt' => fn(OnboardingApplication $o) => self::iso($o->get('submitted')->value),
        'updatedAt' => fn(OnboardingApplication $o) => self::iso($o->get('changed')->value),
        'approval' => function (OnboardingApplication $o, array $a, ResolveContext $c) {
          $approval = $this->approvalService->findLatestFor('hr_onboarding', (int) $o->id());
          return $approval && $approval->access('view', $c->account) ? $approval : NULL;
        },
      ],
    ];
  }

}
