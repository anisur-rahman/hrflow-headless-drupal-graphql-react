<?php

declare(strict_types=1);

namespace Drupal\hrflow_graphql\Controller;

use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\DependencyInjection\AutowireTrait;
use Drupal\Core\Flood\FloodInterface;
use Drupal\hrflow_graphql\GraphqlServer;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;

/**
 * POST /graphql endpoint.
 */
final class GraphqlController extends ControllerBase {

  use AutowireTrait;

  private const MAX_BODY_BYTES = 200_000;

  public function __construct(
    private readonly GraphqlServer $server,
    private readonly FloodInterface $flood,
    ConfigFactoryInterface $configFactory,
  ) {
    $this->configFactory = $configFactory;
  }

  /**
   * Executes a GraphQL request.
   */
  public function execute(Request $request): JsonResponse {
    $response = new JsonResponse();
    $response->headers->set('Cache-Control', 'private, no-store');
    $response->headers->set('X-Content-Type-Options', 'nosniff');

    // Rate limiting per user (or IP for anonymous requests).
    $limit = (int) ($this->config('hrflow_core.settings')->get('rate_limit_per_minute') ?: 300);
    $identifier = $this->currentUser()->isAuthenticated() ? 'uid:' . $this->currentUser()->id() : 'ip:' . $request->getClientIp();
    if (!$this->flood->isAllowed('hrflow_graphql.request', $limit, 60, $identifier)) {
      $response->setStatusCode(429);
      $response->headers->set('Retry-After', '60');
      $response->setData(['errors' => [['message' => 'Too many requests.', 'extensions' => ['code' => 'RATE_LIMITED']]]]);
      return $response;
    }
    $this->flood->register('hrflow_graphql.request', 60, $identifier);

    $content = $request->getContent();
    if (strlen($content) > self::MAX_BODY_BYTES) {
      return $this->badRequest($response, 'Request body too large.');
    }
    try {
      $body = json_decode($content, TRUE, 64, JSON_THROW_ON_ERROR);
    }
    catch (\JsonException) {
      return $this->badRequest($response, 'Request body must be JSON.');
    }
    if (!is_array($body) || !is_string($body['query'] ?? NULL) || $body['query'] === '') {
      return $this->badRequest($response, 'Missing "query".');
    }
    $variables = $body['variables'] ?? NULL;
    if ($variables !== NULL && !is_array($variables)) {
      return $this->badRequest($response, '"variables" must be an object.');
    }
    $operationName = is_string($body['operationName'] ?? NULL) ? $body['operationName'] : NULL;

    $result = $this->server->execute($body['query'], $variables, $operationName);
    $response->setData($result->toArray());
    return $response;
  }

  /**
   * Builds a 400 response.
   */
  private function badRequest(JsonResponse $response, string $message): JsonResponse {
    $response->setStatusCode(400);
    $response->setData(['errors' => [['message' => $message, 'extensions' => ['code' => 'BAD_REQUEST']]]]);
    return $response;
  }

}
