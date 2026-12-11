<?php

declare(strict_types=1);

namespace Drupal\hrflow_leave\EventSubscriber;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\hrflow_approval\Event\ApprovalDecidedEvent;
use Drupal\hrflow_leave\LeaveService;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;

/**
 * Applies final approval decisions to leave requests.
 */
final class LeaveApprovalSubscriber implements EventSubscriberInterface {

  public function __construct(
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly LeaveService $leaveService,
  ) {}

  /**
   * {@inheritdoc}
   */
  public static function getSubscribedEvents(): array {
    return [ApprovalDecidedEvent::NAME => 'onDecided'];
  }

  /**
   * Updates the leave request and balance.
   */
  public function onDecided(ApprovalDecidedEvent $event): void {
    if ($event->approval->get('type')->value !== 'leave') {
      return;
    }
    $request = $this->entityTypeManager->getStorage('hr_leave_request')->load($event->approval->get('target_id')->value);
    if ($request) {
      $this->leaveService->applyDecision($request, $event->approved, $event->comment, $event->deciderEmployeeId);
    }
  }

}
