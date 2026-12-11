<?php

declare(strict_types=1);

namespace Drupal\hrflow_demo\Drush\Commands;

use Drupal\Core\Session\AccountSwitcherInterface;
use Drupal\Core\Session\UserSession;
use Drupal\hrflow_demo\DemoSeeder;
use Drush\Attributes as CLI;
use Drush\Commands\AutowireTrait;
use Drush\Commands\DrushCommands;

/**
 * Drush commands for synthetic demo data.
 */
final class HrflowDemoCommands extends DrushCommands {

  use AutowireTrait;

  public function __construct(
    private readonly DemoSeeder $seeder,
    private readonly AccountSwitcherInterface $accountSwitcher,
  ) {
    parent::__construct();
  }

  /**
   * Generates repeatable synthetic HR data and demo users.
   */
  #[CLI\Command(name: 'hrflow:seed')]
  #[CLI\Option(name: 'password', description: 'Password for the demo accounts (or set HRFLOW_DEMO_PASSWORD).')]
  #[CLI\Option(name: 'employees', description: 'Number of employees to generate.')]
  #[CLI\Usage(name: 'drush hrflow:seed --password="$HRFLOW_DEMO_PASSWORD"', description: 'Seed all demo data.')]
  public function seed(array $options = ['password' => NULL, 'employees' => 500]): int {
    $password = $options['password'] ?: getenv('HRFLOW_DEMO_PASSWORD');
    if (!$password || strlen($password) < 10) {
      $this->logger()->error('Provide a demo password of at least 10 characters with --password or HRFLOW_DEMO_PASSWORD.');
      return self::EXIT_FAILURE;
    }
    // Run as user 1 so audit entries have an actor; services that check
    // permissions are not used for bulk inserts.
    $this->accountSwitcher->switchTo(new UserSession(['uid' => 1, 'roles' => ['authenticated']]));
    try {
      foreach ($this->seeder->seed($password, max(30, (int) $options['employees'])) as $line) {
        $this->logger()->success($line);
      }
    }
    finally {
      $this->accountSwitcher->switchBack();
    }
    return self::EXIT_SUCCESS;
  }

}
