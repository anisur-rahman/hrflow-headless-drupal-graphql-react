<?php

declare(strict_types=1);

namespace Drupal\hrflow_core\Hook;

use Drupal\Core\Hook\Attribute\Hook;

/**
 * Hook implementations for hrflow_core.
 */
final class CoreHooks {

  /**
   * Implements hook_mail().
   */
  #[Hook('mail')]
  public function mail(string $key, array &$message, array $params): void {
    if ($key === 'notification') {
      $message['subject'] = 'HRFlow: ' . mb_substr($params['message'], 0, 80);
      $message['body'][] = $params['message'];
      if (!empty($params['link'])) {
        $message['body'][] = 'Open HRFlow: ' . $params['link'];
      }
    }
  }

}
