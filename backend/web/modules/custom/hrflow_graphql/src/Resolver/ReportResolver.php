<?php

declare(strict_types=1);

namespace Drupal\hrflow_graphql\Resolver;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\hrflow_core\Exception\HrflowException;
use Drupal\hrflow_employee\HrAccess;
use Drupal\hrflow_graphql\ResolveContext;
use Drupal\hrflow_reporting\ReportService;

/**
 * Dashboard statistics and workforce reports.
 */
final class ReportResolver extends ResolverBase {

  public function __construct(
    EntityTypeManagerInterface $entityTypeManager,
    HrAccess $hrAccess,
    private readonly ReportService $reportService,
  ) {
    parent::__construct($entityTypeManager, $hrAccess);
  }

  /**
   * {@inheritdoc}
   */
  public function resolvers(): array {
    return [
      'Query' => [
        'dashboardStatistics' => function ($s, array $a, ResolveContext $c) {
          [$scope, $label] = $this->scope($c, FALSE);
          $stats = $this->reportService->dashboard($scope);
          $stats['scope'] = $label;
          $stats['pendingApprovals'] = $this->pendingApprovals($c);
          // Candidate pipeline numbers are recruitment data.
          if (!$c->account->hasPermission('manage recruitment')) {
            $stats['activeCandidates'] = 0;
          }
          $stats['recentActivity'] = [];
          if ($c->account->hasPermission('view audit log')) {
            $ids = $this->query('hr_audit_log')->sort('id', 'DESC')->range(0, 8)->execute();
            $stats['recentActivity'] = array_values($this->entityTypeManager->getStorage('hr_audit_log')->loadMultiple($ids));
          }
          return $stats;
        },
        'workforceReports' => function ($s, array $a, ResolveContext $c) {
          [$scope, $label] = $this->scope($c, TRUE);
          return ['scope' => $label] + $this->reportService->workforce($scope);
        },
      ],
    ];
  }

  /**
   * Employee scope for aggregates.
   *
   * @return array{0: int[]|null, 1: string}
   *   Visible employee ids (NULL = all) and a label.
   */
  private function scope(ResolveContext $context, bool $reportsOnly): array {
    if ($context->account->hasPermission('view reports')) {
      return [NULL, 'ORGANIZATION'];
    }
    $me = $this->hrAccess->employeeIdFor($context->account);
    if ($context->account->hasPermission('view team reports') && $me) {
      return [array_merge([$me], $this->hrAccess->reportIds($me)), 'TEAM'];
    }
    if ($reportsOnly) {
      throw HrflowException::forbidden('You do not have access to workforce reports.');
    }
    return [$me ? [$me] : [], 'SELF'];
  }

  /**
   * Pending approvals waiting for the viewer.
   */
  private function pendingApprovals(ResolveContext $context): int {
    $query = $this->query('hr_approval')->condition('status', 'pending');
    $or = $query->orConditionGroup()->condition('approver', $this->hrAccess->employeeIdFor($context->account) ?: 0);
    if ($context->account->hasPermission('process hr approvals')) {
      $or->condition($query->andConditionGroup()->condition('approver_role', 'hr')->notExists('approver'));
    }
    return (int) $query->condition($or)->count()->execute();
  }

}
