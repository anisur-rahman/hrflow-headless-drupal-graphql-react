<?php

declare(strict_types=1);

namespace Drupal\hrflow_approval\Event;

use Drupal\Component\EventDispatcher\Event;
use Drupal\hrflow_approval\Entity\ApprovalRequest;

/**
 * Dispatched when an approval reaches a final decision.
 *
 * Domain modules (leave, onboarding, recruitment) subscribe to apply the
 * outcome to their own entities. Subscribers run inside the approval
 * database transaction: throwing an exception rolls back the decision.
 */
final class ApprovalDecidedEvent extends Event {

  public const NAME = 'hrflow_approval.decided';

  public function __construct(
    public readonly ApprovalRequest $approval,
    public readonly bool $approved,
    public readonly string $comment,
    public readonly ?int $deciderEmployeeId,
  ) {}

}
