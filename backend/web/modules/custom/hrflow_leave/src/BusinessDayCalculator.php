<?php

declare(strict_types=1);

namespace Drupal\hrflow_leave;

use Drupal\Core\Config\ConfigFactoryInterface;

/**
 * Counts working days between two dates, skipping weekends and holidays.
 */
class BusinessDayCalculator {

  public function __construct(private readonly ConfigFactoryInterface $configFactory) {}

  /**
   * Company holidays keyed by Y-m-d.
   *
   * @return array<string, string>
   *   Holiday names keyed by date.
   */
  public function holidays(): array {
    $holidays = [];
    foreach ($this->configFactory->get('hrflow_core.settings')->get('holidays') ?? [] as $holiday) {
      $holidays[$holiday['date']] = $holiday['name'];
    }
    return $holidays;
  }

  /**
   * Inclusive count of working days.
   */
  public function count(string $start, string $end, ?array $holidays = NULL): int {
    $holidays ??= $this->holidays();
    $current = new \DateTimeImmutable($start);
    $last = new \DateTimeImmutable($end);
    $days = 0;
    while ($current <= $last) {
      if ((int) $current->format('N') < 6 && !isset($holidays[$current->format('Y-m-d')])) {
        $days++;
      }
      $current = $current->modify('+1 day');
    }
    return $days;
  }

}
