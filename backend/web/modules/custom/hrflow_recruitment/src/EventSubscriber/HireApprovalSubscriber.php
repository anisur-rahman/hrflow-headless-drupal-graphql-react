<?php

declare(strict_types=1);

namespace Drupal\hrflow_recruitment\EventSubscriber;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\hrflow_approval\Event\ApprovalDecidedEvent;
use Drupal\hrflow_recruitment\RecruitmentService;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;

/**
 * Applies hiring approval outcomes to candidate applications.
 */
final class HireApprovalSubscriber implements EventSubscriberInterface {

  public function __construct(
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly RecruitmentService $recruitmentService,
  ) {}

  /**
   * {@inheritdoc}
   */
  public static function getSubscribedEvents(): array {
    return [ApprovalDecidedEvent::NAME => 'onDecided'];
  }

  /**
   * Updates the application stage.
   */
  public function onDecided(ApprovalDecidedEvent $event): void {
    if ($event->approval->get('type')->value !== 'hire') {
      return;
    }
    $application = $this->entityTypeManager->getStorage('hr_job_application')->load($event->approval->get('target_id')->value);
    if ($application) {
      $this->recruitmentService->applyHireDecision($application, $event->approved, $event->comment);
    }
  }

}
