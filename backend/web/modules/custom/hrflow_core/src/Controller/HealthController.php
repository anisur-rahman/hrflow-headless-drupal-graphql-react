<?php

declare(strict_types=1);

namespace Drupal\hrflow_core\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Database\Connection;
use Drupal\Core\DependencyInjection\AutowireTrait;
use Symfony\Component\HttpFoundation\JsonResponse;

/**
 * Health check used by the ALB / ECS and uptime monitoring.
 */
final class HealthController extends ControllerBase {

  use AutowireTrait;

  public function __construct(private readonly Connection $database) {}

  /**
   * GET /api/health.
   */
  public function check(): JsonResponse {
    try {
      $this->database->query('SELECT 1')->fetchField();
      $status = ['status' => 'ok'];
      $code = 200;
    }
    catch (\Throwable) {
      $status = ['status' => 'unavailable'];
      $code = 503;
    }
    $response = new JsonResponse($status, $code);
    $response->headers->set('Cache-Control', 'no-store');
    return $response;
  }

}
