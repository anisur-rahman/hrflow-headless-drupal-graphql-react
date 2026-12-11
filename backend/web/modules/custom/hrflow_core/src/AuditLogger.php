<?php

declare(strict_types=1);

namespace Drupal\hrflow_core;

use Drupal\Core\Entity\EntityInterface;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Session\AccountProxyInterface;
use Symfony\Component\HttpFoundation\RequestStack;

/**
 * Writes append-only audit entries for security relevant actions.
 */
final class AuditLogger {

  public function __construct(
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly AccountProxyInterface $currentUser,
    private readonly RequestStack $requestStack,
  ) {}

  /**
   * Records an action.
   *
   * @param string $action
   *   Machine name, e.g. "leave.approved".
   * @param \Drupal\Core\Entity\EntityInterface|null $target
   *   The entity acted upon.
   * @param string $message
   *   Human readable summary. Never include sensitive values (salary etc).
   * @param array $details
   *   Extra structured context.
   */
  public function log(string $action, ?EntityInterface $target, string $message, array $details = []): void {
    $this->entityTypeManager->getStorage('hr_audit_log')->create([
      'uid' => $this->currentUser->id(),
      'action' => $action,
      'target_type' => $target?->getEntityTypeId() ?? '',
      'target_id' => $target ? (string) $target->id() : '',
      'message' => mb_substr($message, 0, 512),
      'details' => $details ? json_encode($details, JSON_UNESCAPED_SLASHES) : NULL,
      'ip' => $this->requestStack->getCurrentRequest()?->getClientIp() ?? 'cli',
    ])->save();
  }

}
