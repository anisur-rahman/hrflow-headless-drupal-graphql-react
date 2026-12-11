<?php

declare(strict_types=1);

namespace Drupal\hrflow_reporting;

use Drupal\Component\Datetime\TimeInterface;
use Drupal\Core\Database\Connection;
use Drupal\Core\Database\Query\SelectInterface;

/**
 * Aggregate queries for dashboards and reports.
 *
 * Uses direct, parameterized SQL aggregates instead of loading entities;
 * callers pass the set of employee ids the viewer may see (NULL = all), so
 * record-level security also applies to aggregates.
 */
class ReportService {

  public function __construct(
    private readonly Connection $database,
    private readonly TimeInterface $time,
  ) {}

  /**
   * Headline numbers for the dashboard.
   *
   * @param int[]|null $scope
   *   Visible employee ids or NULL for all.
   */
  public function dashboard(?array $scope): array {
    $today = $this->today();
    $employees = fn() => $this->scoped($this->database->select('hr_employee', 'e'), 'e.id', $scope);
    $count = fn(SelectInterface $q) => (int) $q->countQuery()->execute()->fetchField();

    $total = $count($employees()->fields('e', ['id'])->condition('e.status', 'inactive', '<>'));
    $active = $count($employees()->fields('e', ['id'])->condition('e.status', 'active'));
    $newHires = $count($employees()->fields('e', ['id'])->condition('e.hire_date', date('Y-m-d', strtotime('-30 days', $this->time->getRequestTime())), '>='));
    $onLeave = $count($this->scoped($this->database->select('hr_leave_request', 'l'), 'l.employee', $scope)
      ->fields('l', ['id'])
      ->condition('l.status', 'approved')
      ->condition('l.start_date', $today, '<=')
      ->condition('l.end_date', $today, '>='));
    $openJobs = $count($this->database->select('hr_job_posting', 'j')->fields('j', ['id'])->condition('j.status', 'open'));
    $candidates = $count($this->database->select('hr_job_application', 'a')
      ->fields('a', ['id'])
      ->condition('a.stage', ['hired', 'rejected'], 'NOT IN'));
    $onboarding = $count($this->scoped($this->database->select('hr_onboarding', 'o'), 'o.employee', $scope)
      ->fields('o', ['id'])
      ->condition('o.status', ['draft', 'submitted'], 'IN'));

    return [
      'totalEmployees' => $total,
      'activeEmployees' => $active,
      'newHires' => $newHires,
      'onLeaveToday' => $onLeave,
      'openJobs' => $openJobs,
      'activeCandidates' => $candidates,
      'onboardingInProgress' => $onboarding,
      'departmentHeadcount' => $this->headcountBy('department', $scope, 8),
      'hiresByMonth' => $this->byMonth('hire_date', $scope),
    ];
  }

  /**
   * Full workforce report.
   */
  public function workforce(?array $scope): array {
    $year = (int) date('Y', $this->time->getRequestTime());
    $headcount = (int) $this->scoped($this->database->select('hr_employee', 'e'), 'e.id', $scope)
      ->condition('e.status', 'inactive', '<>')->countQuery()->execute()->fetchField();
    $terminations = $this->byMonth('termination_date', $scope);
    $terminated12 = array_sum(array_column($terminations, 'value'));

    return [
      'headcount' => $headcount,
      'turnoverRate' => $headcount ? round($terminated12 / ($headcount + $terminated12 / 2) * 100, 1) : 0.0,
      'headcountByDepartment' => $this->headcountBy('department', $scope),
      'headcountByLocation' => $this->headcountBy('location', $scope),
      'employmentTypes' => $this->grouped('employment_type', $scope),
      'genderDistribution' => $this->grouped('gender', $scope),
      'ageBands' => $this->ageBands($scope),
      'hiresByMonth' => $this->byMonth('hire_date', $scope),
      'terminationsByMonth' => $terminations,
      'leaveUtilization' => $this->leaveUtilization($scope, $year),
      'recruitmentFunnel' => $this->recruitmentFunnel(),
      'onboardingStatus' => $this->simpleGroup('hr_onboarding', 'status', $scope !== NULL ? ['employee', $scope] : NULL),
    ];
  }

  /**
   * Headcount grouped by a referenced organization entity.
   */
  private function headcountBy(string $field, ?array $scope, int $limit = 50): array {
    $table = $field === 'department' ? 'hr_department' : 'hr_location';
    $query = $this->scoped($this->database->select('hr_employee', 'e'), 'e.id', $scope);
    $query->innerJoin($table, 'r', "r.id = e.$field");
    $query->addField('r', 'name', 'label');
    $query->addExpression('COUNT(e.id)', 'value');
    $query->condition('e.status', 'inactive', '<>')
      ->groupBy('r.name')
      ->orderBy('value', 'DESC')
      ->range(0, $limit);
    return $this->rows($query);
  }

  /**
   * Employee counts grouped by a plain column.
   */
  private function grouped(string $column, ?array $scope): array {
    $query = $this->scoped($this->database->select('hr_employee', 'e'), 'e.id', $scope);
    $query->addExpression("COALESCE(NULLIF(e.$column, ''), 'Not specified')", 'label');
    $query->addExpression('COUNT(e.id)', 'value');
    $query->condition('e.status', 'inactive', '<>')->groupBy('label')->orderBy('value', 'DESC');
    return $this->rows($query);
  }

  /**
   * Age bands computed from date of birth.
   */
  private function ageBands(?array $scope): array {
    $query = $this->scoped($this->database->select('hr_employee', 'e'), 'e.id', $scope);
    $query->addExpression('TIMESTAMPDIFF(YEAR, e.date_of_birth, CURDATE())', 'age');
    $query->condition('e.status', 'inactive', '<>')->isNotNull('e.date_of_birth');
    $bands = ['Under 25' => 0, '25-34' => 0, '35-44' => 0, '45-54' => 0, '55+' => 0];
    foreach ($query->execute()->fetchCol() as $age) {
      $age = (int) $age;
      $key = match (TRUE) {
        $age < 25 => 'Under 25',
        $age < 35 => '25-34',
        $age < 45 => '35-44',
        $age < 55 => '45-54',
        default => '55+',
      };
      $bands[$key]++;
    }
    return array_map(fn($label, $value) => ['label' => $label, 'value' => (float) $value], array_keys($bands), $bands);
  }

  /**
   * Counts per month over the last 12 months for a date column.
   */
  private function byMonth(string $column, ?array $scope): array {
    $now = $this->time->getRequestTime();
    $months = [];
    for ($i = 11; $i >= 0; $i--) {
      $months[date('Y-m', strtotime("first day of -$i months", $now))] = 0;
    }
    $query = $this->scoped($this->database->select('hr_employee', 'e'), 'e.id', $scope);
    $query->addExpression("SUBSTRING(e.$column, 1, 7)", 'month');
    $query->addExpression('COUNT(e.id)', 'value');
    $query->condition("e.$column", array_key_first($months) . '-01', '>=')
      ->groupBy('month');
    foreach ($query->execute() as $row) {
      if (isset($months[$row->month])) {
        $months[$row->month] = (int) $row->value;
      }
    }
    return array_map(fn($label, $value) => [
      'label' => $label,
      'value' => (float) $value,
    ], array_keys($months), $months);
  }

  /**
   * Approved leave days by type for a year.
   */
  private function leaveUtilization(?array $scope, int $year): array {
    $query = $this->scoped($this->database->select('hr_leave_request', 'l'), 'l.employee', $scope);
    $query->addField('l', 'leave_type', 'label');
    $query->addExpression('SUM(l.days)', 'value');
    $query->condition('l.status', 'approved')
      ->condition('l.start_date', "$year-01-01", '>=')
      ->condition('l.start_date', "$year-12-31", '<=')
      ->groupBy('l.leave_type');
    return $this->rows($query);
  }

  /**
   * Applications by pipeline stage in pipeline order.
   */
  private function recruitmentFunnel(): array {
    $counts = [];
    foreach ($this->simpleGroup('hr_job_application', 'stage', NULL) as $row) {
      $counts[$row['label']] = $row['value'];
    }
    $order = ['applied', 'screening', 'interview', 'offer', 'hired', 'rejected'];
    return array_map(fn($stage) => ['label' => $stage, 'value' => (float) ($counts[$stage] ?? 0)], $order);
  }

  /**
   * COUNT(*) grouped by one column of a table.
   */
  private function simpleGroup(string $table, string $column, ?array $scope): array {
    $query = $this->database->select($table, 't');
    $query->addField('t', $column, 'label');
    $query->addExpression('COUNT(t.id)', 'value');
    if ($scope !== NULL) {
      [$field, $ids] = $scope;
      $ids ? $query->condition("t.$field", $ids, 'IN') : $query->alwaysFalse();
    }
    $query->groupBy("t.$column");
    return $this->rows($query);
  }

  /**
   * Applies the employee scope to a query.
   */
  private function scoped(SelectInterface $query, string $column, ?array $scope): SelectInterface {
    if ($scope !== NULL) {
      $scope ? $query->condition($column, $scope, 'IN') : $query->alwaysFalse();
    }
    return $query;
  }

  /**
   * Normalizes label/value rows.
   */
  private function rows(SelectInterface $query): array {
    $rows = [];
    foreach ($query->execute() as $row) {
      $rows[] = ['label' => (string) $row->label, 'value' => (float) $row->value];
    }
    return $rows;
  }

  /**
   * Today's date.
   */
  private function today(): string {
    return date('Y-m-d', $this->time->getRequestTime());
  }

}
