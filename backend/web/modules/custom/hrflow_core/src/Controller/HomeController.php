<?php

declare(strict_types=1);

namespace Drupal\hrflow_core\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Routing\TrustedRedirectResponse;
use Symfony\Component\HttpFoundation\RedirectResponse;

/**
 * Drupal front page: sends people where they actually work.
 *
 * Drupal only serves the API and the admin UI; the React app is the user
 * interface. Anonymous users get the login form, administrators the admin
 * UI and everyone else is redirected to the React app.
 */
final class HomeController extends ControllerBase {

  /**
   * GET /hrflow-home.
   */
  public function home(): RedirectResponse {
    $account = $this->currentUser();
    if ($account->isAnonymous()) {
      return $this->redirect('user.login');
    }
    if ($account->hasPermission('access administration pages')) {
      return $this->moduleHandler()->moduleExists('hrflow_admin')
        ? $this->redirect('hrflow_admin.dashboard')
        : $this->redirect('system.admin');
    }
    $frontend = getenv('HRFLOW_FRONTEND_ORIGIN') ?: '/';
    $response = new TrustedRedirectResponse(rtrim($frontend, '/') . '/dashboard');
    $response->getCacheableMetadata()->setCacheMaxAge(0);
    return $response;
  }

}
