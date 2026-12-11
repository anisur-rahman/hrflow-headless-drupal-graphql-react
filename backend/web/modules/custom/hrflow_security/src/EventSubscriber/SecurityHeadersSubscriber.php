<?php

declare(strict_types=1);

namespace Drupal\hrflow_security\EventSubscriber;

use Drupal\Core\Site\Settings;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;
use Symfony\Component\HttpKernel\Event\ResponseEvent;
use Symfony\Component\HttpKernel\KernelEvents;

/**
 * Adds strict security headers to API responses.
 */
final class SecurityHeadersSubscriber implements EventSubscriberInterface {

  /**
   * {@inheritdoc}
   */
  public static function getSubscribedEvents(): array {
    return [KernelEvents::RESPONSE => ['onResponse', -10]];
  }

  /**
   * Sets headers on /graphql, /api/* and the JSON login/logout routes.
   */
  public function onResponse(ResponseEvent $event): void {
    if (!$event->isMainRequest()) {
      return;
    }
    $path = $event->getRequest()->getPathInfo();
    if (!preg_match('#^/(graphql|api/|user/(login|logout))#', $path)) {
      return;
    }
    $headers = $event->getResponse()->headers;
    $headers->set('X-Content-Type-Options', 'nosniff');
    $headers->set('X-Frame-Options', 'DENY');
    $headers->set('Referrer-Policy', 'no-referrer');
    $headers->set('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
    $headers->set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    $headers->set('Cross-Origin-Resource-Policy', 'same-origin');
    if (Settings::get('hrflow_environment', 'development') !== 'development') {
      $headers->set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
  }

}
