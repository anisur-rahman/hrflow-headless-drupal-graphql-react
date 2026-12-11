<?php

declare(strict_types=1);

namespace Drupal\hrflow_graphql\Resolver;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\hrflow_benefits\BenefitsService;
use Drupal\hrflow_benefits\Entity\BenefitEnrollment;
use Drupal\hrflow_benefits\Entity\BenefitPlan;
use Drupal\hrflow_core\Exception\HrflowException;
use Drupal\hrflow_employee\HrAccess;
use Drupal\hrflow_graphql\ResolveContext;

/**
 * Benefit plans and enrollments.
 */
final class BenefitsResolver extends ResolverBase {

  public function __construct(
    EntityTypeManagerInterface $entityTypeManager,
    HrAccess $hrAccess,
    private readonly BenefitsService $benefitsService,
  ) {
    parent::__construct($entityTypeManager, $hrAccess);
  }

  /**
   * {@inheritdoc}
   */
  public function resolvers(): array {
    return [
      'Query' => [
        'benefitsPlans' => function ($s, array $a) {
          $query = $this->query('hr_benefit_plan')->condition('active', 1)->sort('plan_type')->sort('employee_cost');
          if (!empty($a['type'])) {
            $query->condition('plan_type', self::enumIn($a['type']));
          }
          return array_values($this->entityTypeManager->getStorage('hr_benefit_plan')->loadMultiple($query->execute()));
        },
        'benefitEnrollments' => function ($s, array $a, ResolveContext $c) {
          $employee = $this->targetEmployee($c, $a['employeeId'] ?? NULL);
          $own = $this->hrAccess->employeeIdFor($c->account) === (int) $employee->id();
          if (!$own && !$c->account->hasPermission('manage benefits')) {
            throw HrflowException::notFound('Employee');
          }
          $query = $this->query('hr_benefit_enrollment')->condition('employee', $employee->id())->sort('effective_date', 'DESC')->sort('id', 'DESC');
          if (empty($a['includeHistory'])) {
            $query->condition('status', 'active');
          }
          return array_values($this->entityTypeManager->getStorage('hr_benefit_enrollment')->loadMultiple($query->execute()));
        },
        'enrollmentWindow' => fn($s, array $a, ResolveContext $c) => $this->benefitsService->enrollmentWindow($this->targetEmployee($c, $a['employeeId'] ?? NULL)),
      ],
      'Mutation' => [
        'enrollBenefits' => function ($s, array $a, ResolveContext $c) {
          $input = $a['input'];
          $employee = $this->targetEmployee($c, $input['employeeId'] ?? NULL);
          $plan = $this->loadAccessible('hr_benefit_plan', $input['planId'], $c, 'Benefit plan');
          return $this->benefitsService->enroll($employee, $plan, self::enumIn($input['coverageLevel']), $input['dependents'] ?? []);
        },
      ],
      'BenefitPlan' => [
        'type' => fn(BenefitPlan $p) => strtoupper($p->get('plan_type')->value),
        'employeeMonthlyCost' => fn(BenefitPlan $p) => (float) $p->get('employee_cost')->value,
        'employerMonthlyCost' => fn(BenefitPlan $p) => (float) $p->get('employer_cost')->value,
        'eligibleEmploymentTypes' => fn(BenefitPlan $p) => array_map('strtoupper', array_filter(explode(',', (string) $p->get('eligible_types')->value))),
        'minTenureDays' => fn(BenefitPlan $p) => (int) $p->get('min_tenure_days')->value,
        'ineligibilityReason' => function (BenefitPlan $p, array $a, ResolveContext $c) {
          $employee = $this->hrAccess->employeeFor($c->account);
          return $employee ? $this->benefitsService->ineligibilityReason($p, $employee) : 'No employee record.';
        },
      ],
      'BenefitEnrollment' => [
        'dependents' => fn(BenefitEnrollment $e) => $e->json('dependents'),
        'monthlyCost' => fn(BenefitEnrollment $e) => (float) $e->get('monthly_cost')->value,
      ],
    ];
  }

}
