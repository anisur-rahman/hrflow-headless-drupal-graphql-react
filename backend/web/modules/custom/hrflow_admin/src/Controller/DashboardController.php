<?php

declare(strict_types=1);

namespace Drupal\hrflow_admin\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Datetime\DateFormatterInterface;
use Drupal\Core\DependencyInjection\AutowireTrait;
use Drupal\Core\Url;
use Drupal\hrflow_reporting\ReportService;

/**
 * HRFlow overview page inside the Drupal admin.
 */
final class DashboardController extends ControllerBase {

  use AutowireTrait;

  public function __construct(
    private readonly ReportService $reportService,
    private readonly DateFormatterInterface $dateFormatter,
  ) {}

  /**
   * Builds the dashboard.
   */
  public function build(): array {
    $stats = $this->reportService->dashboard(NULL);
    $storage = fn(string $type) => $this->entityTypeManager()->getStorage($type);
    $pending = (int) $storage('hr_approval')->getQuery()->accessCheck(FALSE)->condition('status', 'pending')->count()->execute();
    $users = (int) $storage('user')->getQuery()->accessCheck(FALSE)->condition('uid', 0, '>')->count()->execute();

    $cards = [
      ['label' => $this->t('Active employees'), 'value' => $stats['activeEmployees']],
      ['label' => $this->t('New hires (30 days)'), 'value' => $stats['newHires']],
      ['label' => $this->t('On leave today'), 'value' => $stats['onLeaveToday']],
      ['label' => $this->t('Pending approvals'), 'value' => $pending],
      ['label' => $this->t('Open jobs'), 'value' => $stats['openJobs']],
      ['label' => $this->t('Active candidates'), 'value' => $stats['activeCandidates']],
      ['label' => $this->t('Onboarding in progress'), 'value' => $stats['onboardingInProgress']],
      ['label' => $this->t('User accounts'), 'value' => $users],
    ];

    $activity = [];
    $logStorage = $this->entityTypeManager()->getStorage('hr_audit_log');
    $ids = $logStorage->getQuery()->accessCheck(FALSE)->sort('id', 'DESC')->range(0, 10)->execute();
    /** @var \Drupal\hrflow_core\Entity\AuditLog $log */
    foreach ($logStorage->loadMultiple($ids) as $log) {
      $activity[] = [
        'when' => $this->dateFormatter->format((int) $log->get('created')->value, 'short'),
        'actor' => $log->get('uid')->entity?->label() ?? $this->t('System'),
        'action' => $log->get('action')->value,
        'message' => $log->get('message')->value,
      ];
    }

    $max = max(array_column($stats['departmentHeadcount'], 'value') ?: [1]);
    $departments = array_map(fn($row) => [
      'label' => $row['label'],
      'value' => (int) $row['value'],
      'percent' => (int) round($row['value'] / $max * 100),
    ], $stats['departmentHeadcount']);

    $appUrl = rtrim(getenv('HRFLOW_FRONTEND_ORIGIN') ?: '', '/');
    $link = fn($title, string $url, $description) => [
      'title' => $title,
      'url' => $url,
      'description' => $description,
    ];
    $links = [
      $link($this->t('Open the HRFlow app'), $appUrl ? $appUrl . '/dashboard' : '/', $this->t('React interface for employees, managers and HR.')),
      $link($this->t('People'), Url::fromRoute('entity.user.collection')->toString(), $this->t('User accounts and roles.')),
      $link($this->t('Roles & permissions'), Url::fromRoute('user.admin_permissions')->toString(), $this->t('HRFlow permissions per role.')),
      $link($this->t('Recent log messages'), Url::fromRoute('dblog.overview')->toString(), $this->t('API errors and system events.')),
      $link($this->t('Status report'), Url::fromRoute('system.status')->toString(), $this->t('Environment and requirements.')),
      $link($this->t('Extend'), Url::fromRoute('system.modules_list')->toString(), $this->t('Installed HRFlow and contributed modules.')),
    ];

    return [
      '#theme' => 'hrflow_admin_dashboard',
      '#cards' => $cards,
      '#links' => $links,
      '#activity' => $activity,
      '#departments' => $departments,
      '#app_url' => $appUrl,
      '#attached' => ['library' => ['hrflow_admin/dashboard']],
      '#cache' => ['max-age' => 0],
    ];
  }

}
