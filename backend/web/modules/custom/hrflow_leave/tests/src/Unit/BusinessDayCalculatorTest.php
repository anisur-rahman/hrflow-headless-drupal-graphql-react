<?php

declare(strict_types=1);

namespace Drupal\Tests\hrflow_leave\Unit;

use Drupal\hrflow_leave\BusinessDayCalculator;
use Drupal\Tests\UnitTestCase;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;

/**
 * Tests working day calculation.
 */
#[CoversClass(BusinessDayCalculator::class)]
final class BusinessDayCalculatorTest extends UnitTestCase {

  /**
   * The calculator under test.
   */
  private BusinessDayCalculator $calculator;

  /**
   * {@inheritdoc}
   */
  protected function setUp(): void {
    parent::setUp();
    $config = $this->getConfigFactoryStub([
      'hrflow_core.settings' => [
        'holidays' => [
          ['date' => '2026-12-25', 'name' => 'Christmas Day'],
          ['date' => '2027-01-01', 'name' => "New Year's Day"],
        ],
      ],
    ]);
    $this->calculator = new BusinessDayCalculator($config);
  }

  /**
   * Data provider for testCount().
   */
  public static function ranges(): array {
    return [
      'single weekday' => ['2027-01-11', '2027-01-11', 1],
      'full work week' => ['2027-01-11', '2027-01-15', 5],
      'weekend only' => ['2027-01-09', '2027-01-10', 0],
      'spans weekend' => ['2027-01-08', '2027-01-12', 3],
      'skips holidays' => ['2026-12-24', '2027-01-04', 6],
    ];
  }

  /**
   * Tests counting with weekends and holidays.
   */
  #[DataProvider('ranges')]
  public function testCount(string $start, string $end, int $expected): void {
    $this->assertSame($expected, $this->calculator->count($start, $end));
  }

  /**
   * Tests the holiday lookup.
   */
  public function testHolidays(): void {
    $this->assertSame(['2026-12-25' => 'Christmas Day', '2027-01-01' => "New Year's Day"], $this->calculator->holidays());
  }

}
