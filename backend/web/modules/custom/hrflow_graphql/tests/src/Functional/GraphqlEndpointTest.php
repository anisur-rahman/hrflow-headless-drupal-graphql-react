<?php

declare(strict_types=1);

namespace Drupal\Tests\hrflow_graphql\Functional;

use Drupal\Tests\BrowserTestBase;
use GuzzleHttp\RequestOptions;
use PHPUnit\Framework\Attributes\Group;

/**
 * HTTP-level tests of /graphql: CSRF, security headers, JSON login flow.
 */
#[Group('hrflow')]
final class GraphqlEndpointTest extends BrowserTestBase {

  /**
   * {@inheritdoc}
   */
  protected static $modules = ['hrflow_security'];

  /**
   * {@inheritdoc}
   */
  protected $defaultTheme = 'stark';

  /**
   * Anonymous viewer query, CSRF enforcement and headers.
   */
  public function testEndpoint(): void {
    $client = $this->getHttpClient();
    $url = $this->buildUrl('/graphql');
    $json = fn(string $query) => [RequestOptions::JSON => ['query' => $query], RequestOptions::HTTP_ERRORS => FALSE];

    // Anonymous: only "viewer" is public.
    $response = $client->post($url, $json('{ viewer { id } }'));
    $this->assertSame(200, $response->getStatusCode());
    $this->assertSame('{"data":{"viewer":null}}', (string) $response->getBody());
    $this->assertSame('nosniff', $response->getHeaderLine('X-Content-Type-Options'));
    $this->assertSame('DENY', $response->getHeaderLine('X-Frame-Options'));
    $this->assertStringContainsString('no-store', $response->getHeaderLine('Cache-Control'));

    // Malformed request bodies are rejected.
    $response = $client->post($url, [
      RequestOptions::BODY => 'not json',
      RequestOptions::HTTP_ERRORS => FALSE,
      RequestOptions::HEADERS => ['Content-Type' => 'application/json'],
    ]);
    $this->assertSame(400, $response->getStatusCode());

    // Authenticated session without CSRF header is refused.
    $account = $this->drupalCreateUser(['access hrflow api']);
    $this->drupalLogin($account);
    $cookies = $this->getSessionCookies();
    $response = $client->post($url, $json('{ viewer { id } }') + ['cookies' => $cookies]);
    $this->assertSame(403, $response->getStatusCode());

    // With the session's CSRF token the request succeeds.
    $token = (string) $client->get($this->buildUrl('/session/token'), ['cookies' => $cookies])->getBody();
    $response = $client->post($url, $json('{ viewer { id name } }') + [
      'cookies' => $cookies,
      RequestOptions::HEADERS => ['X-CSRF-Token' => $token],
    ]);
    $this->assertSame(200, $response->getStatusCode());
    $data = json_decode((string) $response->getBody(), TRUE);
    $this->assertSame((string) $account->id(), $data['data']['viewer']['id']);
  }

}
