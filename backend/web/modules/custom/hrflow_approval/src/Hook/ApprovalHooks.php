<?php

declare(strict_types=1);

namespace Drupal\hrflow_approval\Hook;

use Drupal\Core\Hook\Attribute\Hook;
use Drupal\hrflow_approval\ApprovalService;

/**
 * Cron: escalate approvals that exceeded the SLA.
 */
final class ApprovalHooks {

  public function __construct(private readonly ApprovalService $approvalService) {}

  /**
   * Implements hook_cron().
   */
  #[Hook('cron')]
  public function cron(): void {
    $this->approvalService->escalateOverdue();
  }

}
