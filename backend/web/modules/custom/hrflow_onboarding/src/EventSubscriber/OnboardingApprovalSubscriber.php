<?php

declare(strict_types=1);

namespace Drupal\hrflow_onboarding\EventSubscriber;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\hrflow_approval\Event\ApprovalDecidedEvent;
use Drupal\hrflow_onboarding\OnboardingService;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;

/**
 * Applies approval outcomes to onboarding applications.
 */
final class OnboardingApprovalSubscriber implements EventSubscriberInterface {

  public function __construct(
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly OnboardingService $onboardingService,
  ) {}

  /**
   * {@inheritdoc}
   */
  public static function getSubscribedEvents(): array {
    return [ApprovalDecidedEvent::NAME => 'onDecided'];
  }

  /**
   * Updates the onboarding status.
   */
  public function onDecided(ApprovalDecidedEvent $event): void {
    if ($event->approval->get('type')->value !== 'onboarding') {
      return;
    }
    $application = $this->entityTypeManager->getStorage('hr_onboarding')->load($event->approval->get('target_id')->value);
    if ($application) {
      $this->onboardingService->applyDecision($application, $event->approved);
    }
  }

}
