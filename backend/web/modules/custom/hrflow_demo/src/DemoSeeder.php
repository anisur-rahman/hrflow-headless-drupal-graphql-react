<?php

declare(strict_types=1);

namespace Drupal\hrflow_demo;

use Drupal\Core\Entity\EntityInterface;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\File\FileExists;
use Drupal\Core\File\FileSystemInterface;
use Drupal\Core\State\StateInterface;
use Drupal\hrflow_approval\ApprovalService;
use Drupal\hrflow_core\AuditLogger;
use Drupal\file\FileUsage\FileUsageInterface;
use Drupal\hrflow_employee\Entity\Employee;
use Drupal\hrflow_leave\BusinessDayCalculator;
use Drupal\hrflow_leave\LeaveService;

/**
 * Generates synthetic HR data.
 *
 * Idempotent: records with natural keys (codes, employee numbers, emails,
 * references) are looked up before creation, and sections without natural
 * keys are guarded by state flags. Uses a fixed random seed so repeated
 * installs produce the same data set.
 */
final class DemoSeeder {

  public const DEMO_USERS = [
    'employee.demo' => ['employee'],
    'manager.demo' => ['employee', 'manager'],
    'hr.demo' => ['employee', 'hr_specialist'],
    'recruiter.demo' => ['employee', 'recruiter'],
    'hradmin.demo' => ['employee', 'hr_admin'],
    'sysadmin.demo' => ['employee', 'system_admin'],
    'auditor.demo' => ['employee', 'auditor'],
  ];

  private const FIRST = [
    'James',
    'Mary',
    'Robert',
    'Patricia',
    'John',
    'Jennifer',
    'Michael',
    'Linda',
    'David',
    'Elizabeth',
    'William',
    'Barbara',
    'Richard',
    'Susan',
    'Joseph',
    'Jessica',
    'Thomas',
    'Sarah',
    'Charles',
    'Karen',
    'Aisha',
    'Wei',
    'Carlos',
    'Priya',
    'Mohammed',
    'Yuki',
    'Olga',
    'Kwame',
    'Sofia',
    'Arjun',
    'Fatima',
    'Lucas',
    'Emma',
    'Noah',
    'Olivia',
    'Liam',
    'Ava',
    'Mateo',
    'Zara',
    'Hiro',
    'Amara',
    'Diego',
    'Ingrid',
    'Rahul',
    'Leila',
    'Tomas',
    'Nia',
    'Andre',
    'Mei',
    'Omar',
  ];
  private const LAST = [
    'Smith',
    'Johnson',
    'Williams',
    'Brown',
    'Jones',
    'Garcia',
    'Miller',
    'Davis',
    'Rodriguez',
    'Martinez',
    'Hernandez',
    'Lopez',
    'Gonzalez',
    'Wilson',
    'Anderson',
    'Thomas',
    'Taylor',
    'Moore',
    'Jackson',
    'Martin',
    'Lee',
    'Perez',
    'Thompson',
    'White',
    'Harris',
    'Sanchez',
    'Clark',
    'Ramirez',
    'Lewis',
    'Robinson',
    'Walker',
    'Young',
    'Allen',
    'King',
    'Wright',
    'Scott',
    'Torres',
    'Nguyen',
    'Hill',
    'Flores',
    'Patel',
    'Kim',
    'Chen',
    'Okafor',
    'Ivanova',
    'Rahman',
    'Silva',
    'Mensah',
    'Tanaka',
    'Novak',
  ];

  private const LOCATIONS = [
    [
      'Washington HQ',
      '1200 Constitution Ave NW',
      'Washington',
      'DC',
      'United States',
      'America/New_York',
      38.8921,
      -77.0302,
    ],
    ['New York Office', '350 5th Ave', 'New York', 'NY', 'United States', 'America/New_York', 40.7484, -73.9857],
    ['Chicago Office', '233 S Wacker Dr', 'Chicago', 'IL', 'United States', 'America/Chicago', 41.8789, -87.6359],
    ['Austin Office', '500 W 2nd St', 'Austin', 'TX', 'United States', 'America/Chicago', 30.2659, -97.7487],
    ['Denver Office', '1700 Lincoln St', 'Denver', 'CO', 'United States', 'America/Denver', 39.7439, -104.9867],
    ['Seattle Office', '400 Broad St', 'Seattle', 'WA', 'United States', 'America/Los_Angeles', 47.6205, -122.3493],
    [
      'San Francisco Office',
      '1 Market St',
      'San Francisco',
      'CA',
      'United States',
      'America/Los_Angeles',
      37.7941,
      -122.3951,
    ],
    ['Atlanta Office', '191 Peachtree St NE', 'Atlanta', 'GA', 'United States', 'America/New_York', 33.7590, -84.3867],
    ['Boston Office', '1 Lincoln St', 'Boston', 'MA', 'United States', 'America/New_York', 42.3539, -71.0574],
    ['Remote (US)', '', '', '', 'United States', 'America/New_York', NULL, NULL],
  ];

  /**
   * Departments: code => [name, position titles].
   */
  private const DEPARTMENTS = [
    'EXEC' => ['Executive Office', ['Chief Executive Officer', 'Chief of Staff', 'Executive Assistant']],
    'HR' => ['Human Resources', ['HR Director', 'HR Specialist', 'HR Generalist', 'Benefits Coordinator']],
    'TA' => ['Talent Acquisition', ['Talent Acquisition Lead', 'Recruiter', 'Recruiting Coordinator']],
    'ENG' => [
      'Engineering',
      [
        'VP of Engineering',
        'Senior Software Engineer',
        'Software Engineer',
        'React Developer',
        'Drupal Developer',
        'QA Engineer',
      ],
    ],
    'IT' => [
      'Information Technology',
      ['IT Director', 'Systems Administrator', 'Help Desk Analyst', 'Security Engineer'],
    ],
    'FIN' => ['Finance', ['Finance Director', 'Financial Analyst', 'Accountant']],
    'MKT' => ['Marketing', ['Marketing Director', 'Content Strategist', 'Marketing Specialist']],
    'SALES' => ['Sales', ['Sales Director', 'Account Executive', 'Sales Development Rep']],
    'OPS' => ['Operations', ['Operations Director', 'Operations Analyst', 'Facilities Coordinator']],
    'LEGAL' => ['Legal & Compliance', ['General Counsel', 'Compliance Analyst', 'Paralegal']],
    'PROD' => ['Product Management', ['Head of Product', 'Product Manager', 'Product Analyst']],
    'DES' => ['Design', ['Design Director', 'UX Designer', 'UX Researcher']],
    'CS' => ['Customer Success', ['Customer Success Director', 'Customer Success Manager', 'Support Specialist']],
    'DATA' => ['Data & Analytics', ['Head of Data', 'Data Engineer', 'Data Analyst']],
    'PMO' => ['Program Management', ['PMO Director', 'Program Manager', 'Project Coordinator']],
  ];

  private const PLANS = [
    ['HRFlow Health PPO', 'medical', 'Blue Horizon Health', 185.00, 620.00, 'full_time,part_time', 0],
    ['HRFlow Health HMO', 'medical', 'Blue Horizon Health', 95.00, 540.00, 'full_time,part_time', 0],
    ['High Deductible Health Plan + HSA', 'medical', 'Summit Care', 45.00, 480.00, 'full_time', 0],
    ['Dental Basic', 'dental', 'BrightSmile Dental', 12.00, 30.00, 'full_time,part_time', 0],
    ['Dental Plus', 'dental', 'BrightSmile Dental', 28.00, 35.00, 'full_time', 0],
    ['Vision Care', 'vision', 'ClearView Vision', 8.00, 12.00, 'full_time,part_time', 0],
    ['401(k) Retirement Plan', 'retirement', 'Evergreen Retirement', 0.00, 0.00, 'full_time,part_time', 90],
    ['Basic Life Insurance', 'life', 'Guardian Mutual', 0.00, 15.00, 'full_time', 0],
    ['Supplemental Life Insurance', 'life', 'Guardian Mutual', 22.00, 0.00, 'full_time', 30],
  ];

  /**
   * Lines of progress output.
   *
   * @var string[]
   */
  private array $log = [];

  /**
   * Midnight today (seed dates are relative to it).
   */
  private int $today;

  public function __construct(
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly StateInterface $state,
    private readonly LeaveService $leaveService,
    private readonly BusinessDayCalculator $calculator,
    private readonly ApprovalService $approvalService,
    private readonly FileUsageInterface $fileUsage,
    private readonly AuditLogger $auditLogger,
    private readonly FileSystemInterface $fileSystem,
  ) {
    $this->today = strtotime('today');
  }

  /**
   * Runs all seed steps.
   *
   * @return string[]
   *   Progress messages.
   */
  public function seed(string $password, int $employeeCount = 500): array {
    mt_srand(2026);
    $locations = $this->seedLocations();
    [$departments, $positions] = $this->seedOrganization();
    $this->seedPlans();
    $employees = $this->seedEmployees($employeeCount, $departments, $positions, $locations);
    $this->seedUsers($password, $departments, $employees);
    $this->seedJobs($departments, $positions, $locations, $employees);
    $this->seedLeave($employees);
    $this->seedOnboarding($employees);
    $this->seedBenefits($employees);
    $this->seedDocuments($employees);
    $this->seedNotifications();
    return $this->log;
  }

  /**
   * Office locations.
   */
  private function seedLocations(): array {
    $result = [];
    foreach (self::LOCATIONS as [$name, $address, $city, $state, $country, $tz, $lat, $lng]) {
      $result[] = $this->findOrCreate('hr_location', ['name' => $name], [
        'address' => $address, 'city' => $city, 'state' => $state, 'country' => $country,
        'timezone' => $tz, 'latitude' => $lat, 'longitude' => $lng,
      ]);
    }
    $this->log[] = sprintf('Locations: %d', count($result));
    return $result;
  }

  /**
   * Departments and positions (50).
   */
  private function seedOrganization(): array {
    $departments = [];
    $positions = [];
    $grades = ['E1', 'M3', 'P4', 'P3', 'P2', 'P1'];
    foreach (self::DEPARTMENTS as $code => [$name, $titles]) {
      $department = $this->findOrCreate('hr_department', ['code' => $code], [
        'name' => $name,
        'description' => "$name department (synthetic).",
      ]);
      $departments[$code] = $department;
      foreach ($titles as $i => $title) {
        $base = $i === 0 ? 150000 : 120000 - $i * 12000;
        $positions[$code][] = $this->findOrCreate('hr_position', ['code' => $code . '-' . ($i + 1)], [
          'title' => $title,
          'grade' => $grades[min($i, 5)],
          'department' => $department->id(),
          'salary_min' => max(42000, $base - 20000),
          'salary_max' => $base + 35000,
        ]);
      }
    }
    // Pad to 50 positions with senior variants.
    $count = array_sum(array_map('count', $positions));
    $codes = array_keys(self::DEPARTMENTS);
    for ($i = 0; $count < 50; $i++, $count++) {
      $code = $codes[$i % count($codes)];
      $source = end($positions[$code]);
      $positions[$code][] = $this->findOrCreate('hr_position', ['code' => $code . '-S' . ($i + 1)], [
        'title' => 'Senior ' . $source->label(),
        'grade' => 'P3',
        'department' => $departments[$code]->id(),
        'salary_min' => (float) $source->get('salary_min')->value + 15000,
        'salary_max' => (float) $source->get('salary_max')->value + 20000,
      ]);
    }
    $this->log[] = sprintf('Departments: %d, positions: %d', count($departments), $count);
    return [$departments, $positions];
  }

  /**
   * Benefit plans.
   */
  private function seedPlans(): void {
    foreach (self::PLANS as [$name, $type, $provider, $employeeCost, $employerCost, $types, $tenure]) {
      $this->findOrCreate('hr_benefit_plan', ['name' => $name], [
        'plan_type' => $type, 'provider' => $provider, 'employee_cost' => $employeeCost,
        'employer_cost' => $employerCost, 'eligible_types' => $types, 'min_tenure_days' => $tenure,
        'description' => "$name provided by $provider (synthetic plan).", 'active' => TRUE,
      ]);
    }
    $this->log[] = sprintf('Benefit plans: %d', count(self::PLANS));
  }

  /**
   * Employees with a realistic reporting hierarchy.
   *
   * EMP-00001 is the CEO; the first employee of each department is its head
   * (reporting to the CEO); the next few are team leads; everyone else
   * reports to a team lead or the head.
   *
   * @return \Drupal\hrflow_employee\Entity\Employee[]
   *   Employees keyed by employee number.
   */
  private function seedEmployees(int $total, array $departments, array $positions, array $locations): array {
    $storage = $this->entityTypeManager->getStorage('hr_employee');
    $codes = array_keys(self::DEPARTMENTS);
    $weights = [
      'EXEC' => 1,
      'HR' => 3,
      'TA' => 2,
      'ENG' => 10,
      'IT' => 4,
      'FIN' => 3,
      'MKT' => 3,
      'SALES' => 6,
      'OPS' => 3,
      'LEGAL' => 1,
      'PROD' => 3,
      'DES' => 2,
      'CS' => 5,
      'DATA' => 3,
      'PMO' => 2,
    ];
    $bag = [];
    foreach ($weights as $code => $weight) {
      $bag = array_merge($bag, array_fill(0, $weight, $code));
    }
    $employees = [];
    $heads = [];
    $leads = [];
    $created = 0;
    for ($n = 1; $n <= $total; $n++) {
      $number = sprintf('EMP-%05d', $n);
      // Deterministic attributes are generated even when the employee exists
      // so that the random sequence stays stable across runs.
      $first = self::FIRST[mt_rand(0, count(self::FIRST) - 1)];
      $last = self::LAST[mt_rand(0, count(self::LAST) - 1)];
      $code = $n <= count($codes) ? $codes[$n - 1] : $bag[mt_rand(0, count($bag) - 1)];
      $isHead = $n <= count($codes);
      $isLead = !$isHead && $n <= count($codes) * 4;
      $deptPositions = $positions[$code];
      $position = $isHead ? $deptPositions[0] : $deptPositions[mt_rand(1, count($deptPositions) - 1)];
      $hireDays = $isHead ? mt_rand(2000, 5000) : (mt_rand(0, 9) === 0 ? mt_rand(5, 120) : mt_rand(120, 4000));
      $statusRoll = mt_rand(1, 100);
      $status = $isHead || $statusRoll > 8 ? 'active' : ($statusRoll > 3 ? 'on_leave' : 'inactive');
      $typeRoll = mt_rand(1, 100);
      $type = $isHead ? 'full_time' : ($typeRoll <= 80 ? 'full_time' : ($typeRoll <= 90 ? 'part_time' : ($typeRoll <= 96 ? 'contractor' : 'intern')));
      $min = (float) $position->get('salary_min')->value;
      $max = (float) $position->get('salary_max')->value;
      $salary = round(mt_rand((int) $min, (int) $max) / 500) * 500;
      $dob = date('Y-m-d', strtotime('-' . mt_rand(21, 63) . ' years -' . mt_rand(0, 364) . ' days', $this->today));
      $gender = ['Female', 'Male', 'Female', 'Male', 'Non-binary', 'Prefer not to say'][mt_rand(0, 5)];
      $location = $locations[mt_rand(0, count($locations) - 1)];

      $manager = NULL;
      if ($n > 1 && $isHead) {
        $manager = $employees['EMP-00001'] ?? NULL;
      }
      elseif ($isLead) {
        $manager = $heads[$code] ?? NULL;
      }
      elseif (!$isHead) {
        $pool = $leads[$code] ?? [];
        $manager = $pool && mt_rand(0, 3) > 0 ? $pool[mt_rand(0, count($pool) - 1)] : ($heads[$code] ?? NULL);
      }

      $existing = $storage->loadByProperties(['employee_number' => $number]);
      if ($existing) {
        $employee = reset($existing);
      }
      else {
        $hireDate = date('Y-m-d', strtotime("-$hireDays days", $this->today));
        $employee = $storage->create([
          'employee_number' => $number,
          'first_name' => $first,
          'last_name' => $last,
          'email' => strtolower("$first.$last.$n@hrflow.example"),
          'phone' => sprintf('(555) %03d-%04d', mt_rand(200, 999), $n),
          'date_of_birth' => $dob,
          'gender' => $gender,
          'hire_date' => $hireDate,
          'termination_date' => $status === 'inactive' ? date('Y-m-d', strtotime('-' . mt_rand(5, 330) . ' days', $this->today)) : NULL,
          'employment_type' => $type,
          'status' => $status,
          'department' => $departments[$code]->id(),
          'position' => $position->id(),
          'location' => $location->id(),
          'manager' => $manager?->id(),
          'salary' => $salary,
        ]);
        if ($status === 'inactive' && $employee->get('termination_date')->value < $hireDate) {
          $employee->set('termination_date', date('Y-m-d', strtotime($hireDate . ' +200 days')));
        }
        $employee->save();
        $created++;
        if ($n % 6 === 0 && $hireDays > 400) {
          // Synthetic promotion half way through the tenure.
          $this->entityTypeManager->getStorage('hr_employment_history')->create([
            'employee' => $employee->id(),
            'change_type' => 'promotion',
            'effective_date' => date('Y-m-d', strtotime('-' . intdiv($hireDays, 2) . ' days', $this->today)),
            'description' => 'Promoted to ' . $position->label(),
            'to_position' => $position->id(),
            'to_department' => $departments[$code]->id(),
          ])->save();
        }
      }
      $employees[$number] = $employee;
      if ($isHead) {
        $heads[$code] = $employee;
        if (!$departments[$code]->get('head')->target_id) {
          $departments[$code]->set('head', $employee->id())->save();
        }
      }
      if ($isLead && $status === 'active') {
        $leads[$code][] = $employee;
      }
    }
    $this->log[] = sprintf('Employees: %d (%d new)', count($employees), $created);
    return $employees;
  }

  /**
   * Demo login accounts linked to employees.
   */
  private function seedUsers(string $password, array $departments, array $employees): void {
    $userStorage = $this->entityTypeManager->getStorage('user');
    $byDept = fn(string $code, bool $head) => array_values(array_filter(
      $employees,
      fn(Employee $e) => (int) $e->get('department')->target_id === (int) $departments[$code]->id()
        && $e->get('status')->value === 'active'
        && $head === ((int) $departments[$code]->get('head')->target_id === (int) $e->id()),
    ));
    $managerEmployee = $byDept('ENG', TRUE)[0];
    $managerIds = array_flip(array_map(fn(Employee $e) => (int) $e->get('manager')->target_id, $employees));
    // The demo employee is an individual contributor (no reports).
    $directReports = array_values(array_filter($employees, fn(Employee $e) => (int) $e->get('manager')->target_id === (int) $managerEmployee->id()
      && $e->get('status')->value === 'active'
      && $e->get('employment_type')->value === 'full_time'
      && !isset($managerIds[(int) $e->id()])));
    $map = [
      'employee.demo' => $directReports[0],
      'manager.demo' => $managerEmployee,
      'hr.demo' => $byDept('HR', FALSE)[0],
      'recruiter.demo' => $byDept('TA', FALSE)[0],
      'hradmin.demo' => $byDept('HR', TRUE)[0],
      'sysadmin.demo' => $byDept('IT', TRUE)[0],
      'auditor.demo' => $byDept('FIN', FALSE)[0],
    ];
    foreach (self::DEMO_USERS as $name => $roles) {
      $accounts = $userStorage->loadByProperties(['name' => $name]);
      $user = $accounts ? reset($accounts) : $userStorage->create([
        'name' => $name,
        'mail' => "$name@hrflow.example",
        'status' => 1,
      ]);
      $user->setPassword($password);
      foreach ($roles as $role) {
        $user->addRole($role);
      }
      $user->activate()->save();
      $employee = $map[$name];
      $linked = $this->entityTypeManager->getStorage('hr_employee')->loadByProperties(['user_id' => $user->id()]);
      if (!$linked) {
        $employee->set('user_id', $user->id());
        $employee->save();
      }
    }
    // Make sure the demo employee is eligible for everything shown in demos.
    $demo = $map['employee.demo'];
    if ($demo->get('hire_date')->value > date('Y-m-d', strtotime('-400 days', $this->today))) {
      $demo->set('hire_date', date('Y-m-d', strtotime('-800 days', $this->today)))->save();
    }
    $this->log[] = 'Demo users: ' . implode(', ', array_keys(self::DEMO_USERS));
  }

  /**
   * Job postings (100) and candidate applications (300).
   */
  private function seedJobs(array $departments, array $positions, array $locations, array $employees): void {
    $jobs = [];
    $codes = array_keys(self::DEPARTMENTS);
    $heads = array_map(fn($d) => $d->get('head')->target_id, $departments);
    for ($i = 1; $i <= 100; $i++) {
      $code = $codes[mt_rand(0, count($codes) - 1)];
      $position = $positions[$code][mt_rand(1, count($positions[$code]) - 1)];
      $statusRoll = mt_rand(1, 10);
      $jobs[] = $this->findOrCreate('hr_job_posting', ['reference' => sprintf('REQ-SEED-%04d', $i)], [
        'title' => $position->label(),
        'description' => sprintf("We are hiring a %s to join our %s team. This synthetic posting is for demonstration only.\n\nResponsibilities include collaborating with cross-functional teams and delivering high quality work.", $position->label(), self::DEPARTMENTS[$code][0]),
        'department' => $departments[$code]->id(),
        'position' => $position->id(),
        'location' => $locations[mt_rand(0, count($locations) - 1)]->id(),
        'hiring_manager' => $heads[$code],
        'employment_type' => mt_rand(1, 10) > 8 ? 'contractor' : 'full_time',
        'status' => $statusRoll <= 6 ? 'open' : ($statusRoll <= 8 ? 'closed' : 'draft'),
        'openings' => mt_rand(1, 3),
        'closing_date' => date('Y-m-d', strtotime('+' . mt_rand(-60, 90) . ' days', $this->today)),
        'salary_min' => $position->get('salary_min')->value,
        'salary_max' => $position->get('salary_max')->value,
      ]);
    }
    $stages = [
      'applied',
      'applied',
      'applied',
      'screening',
      'screening',
      'interview',
      'interview',
      'offer',
      'hired',
      'rejected',
      'rejected',
    ];
    $sources = ['LinkedIn', 'Referral', 'Company website', 'Indeed', 'University fair'];
    $open = array_values(array_filter($jobs, fn($j) => $j->get('status')->value !== 'draft'));
    for ($i = 1; $i <= 300; $i++) {
      $job = $open[mt_rand(0, count($open) - 1)];
      $stage = $stages[mt_rand(0, count($stages) - 1)];
      $name = self::FIRST[mt_rand(0, count(self::FIRST) - 1)] . ' ' . self::LAST[mt_rand(0, count(self::LAST) - 1)];
      $created = strtotime('-' . mt_rand(1, 120) . ' days', $this->today);
      $history = [
        ['stage' => 'applied', 'note' => 'Application received', 'by' => 'recruiter.demo', 'at' => date('c', $created)],
      ];
      if ($stage !== 'applied') {
        $history[] = [
          'stage' => $stage,
          'note' => 'Moved to ' . $stage,
          'by' => 'recruiter.demo',
          'at' => date('c', $created + 86400 * mt_rand(1, 20)),
        ];
      }
      $application = $this->findOrCreate('hr_job_application', ['email' => sprintf('candidate%03d@candidates.example', $i)], [
        'job' => $job->id(),
        'candidate_name' => $name,
        'phone' => sprintf('(555) 01%d-%04d', mt_rand(0, 9), $i),
        'source' => $sources[mt_rand(0, count($sources) - 1)],
        'stage' => $stage,
        'rating' => mt_rand(0, 5),
        'interview_at' => $stage === 'interview' ? strtotime('+' . mt_rand(1, 14) . ' days 10:00', $this->today) : NULL,
        'notes' => 'Synthetic candidate for demonstration.',
        'stage_history' => json_encode($history),
        'created' => $created,
      ]);
      unset($application);
    }
    $this->log[] = 'Job postings: 100, applications: 300';
  }

  /**
   * Leave requests (200) with consistent balances and approvals.
   */
  private function seedLeave(array $employees): void {
    if ($this->state->get('hrflow_demo.leave')) {
      $this->log[] = 'Leave: already seeded';
      return;
    }
    $storage = $this->entityTypeManager->getStorage('hr_leave_request');
    $active = array_values(array_filter($employees, fn(Employee $e) => $e->get('status')->value !== 'inactive' && $e->get('manager')->target_id));
    shuffle($active);
    $demo = $this->demoEmployee('employee.demo');
    $reasons = [
      'Family vacation',
      'Medical appointment',
      'Personal matters',
      'Visiting relatives',
      'Flu',
      'Moving house',
      'Wedding',
      'Conference recovery',
    ];
    $types = ['annual', 'annual', 'annual', 'sick', 'sick', 'personal', 'unpaid'];
    $count = 0;
    $approvals = 0;
    $holidays = $this->calculator->holidays();
    for ($i = 0; $count < 200 && $i < 400; $i++) {
      // One request per employee (plus four for the demo employee) keeps
      // the seeded data free of overlapping requests.
      $employee = $i < 4 && $demo ? $demo : $active[$i % count($active)];
      if ($i >= 4 && $demo && $employee->id() === $demo->id()) {
        continue;
      }
      $type = $i < 4 ? ['annual', 'sick', 'annual', 'personal'][$i] : $types[mt_rand(0, count($types) - 1)];
      $offset = $i < 4 ? [-150, -60, 30, 70][$i] : mt_rand(-200, 60);
      $start = date('Y-m-d', strtotime("$offset days", $this->today));
      while ((int) date('N', strtotime($start)) >= 6) {
        $start = date('Y-m-d', strtotime("$start +1 day"));
      }
      $end = date('Y-m-d', strtotime($start . ' +' . ($type === 'sick' ? mt_rand(0, 2) : mt_rand(0, 6)) . ' days'));
      if (substr($start, 0, 4) !== substr($end, 0, 4)) {
        $end = substr($start, 0, 4) . '-12-31';
      }
      $days = $this->calculator->count($start, $end, $holidays);
      if ($days < 1) {
        continue;
      }
      $future = $start > date('Y-m-d', $this->today);
      $status = $future ? (mt_rand(0, 2) ? 'pending' : 'approved') : (mt_rand(0, 9) ? 'approved' : 'rejected');
      if ($i === 2 || $i === 3) {
        $status = 'pending';
      }
      $manager = $employee->get('manager')->entity;
      $request = $storage->create([
        'employee' => $employee->id(),
        'leave_type' => $type,
        'start_date' => $start,
        'end_date' => $end,
        'days' => $days,
        'reason' => $reasons[mt_rand(0, count($reasons) - 1)],
        'status' => $status,
        'decided_by' => $status === 'pending' ? NULL : $manager?->id(),
        'decided' => $status === 'pending' ? NULL : strtotime($start . ' -3 days'),
        'decision_comment' => $status === 'rejected' ? 'Team coverage is insufficient for these dates.' : NULL,
      ]);
      $request->save();
      if (in_array($type, LeaveService::BALANCE_TYPES, TRUE)) {
        $balance = $this->leaveService->getBalance((int) $employee->id(), $type, (int) substr($start, 0, 4));
        if ($status === 'approved') {
          $balance->set('used', (float) $balance->get('used')->value + $days);
        }
        elseif ($status === 'pending') {
          $balance->set('pending', (float) $balance->get('pending')->value + $days);
        }
        $balance->save();
      }
      $approval = $this->approvalService->start('leave', 'hr_leave_request', (int) $request->id(), $employee, ['manager'], $request->label(), "$days working day(s). " . $request->get('reason')->value);
      if ($status !== 'pending') {
        $approval->set('status', $status);
        $approval->set('decided', $request->get('decided')->value);
        $history = $approval->json('history');
        $history[] = [
          'action' => $status,
          'level' => 1,
          'actor' => $manager?->label() ?? 'HR',
          'comment' => (string) $request->get('decision_comment')->value,
          'at' => date('c', (int) $request->get('decided')->value),
        ];
        $approval->setJson('history', $history);
        $approval->save();
        $this->auditLogger->log('leave.' . $status, $request, ucfirst($status) . ' ' . $request->label());
      }
      $approvals++;
      $count++;
    }
    $this->state->set('hrflow_demo.leave', TRUE);
    $this->log[] = sprintf('Leave requests: %d, approvals: %d', $count, $approvals);
  }

  /**
   * Onboarding applications (100) for the most recent hires.
   */
  private function seedOnboarding(array $employees): void {
    if ($this->state->get('hrflow_demo.onboarding')) {
      $this->log[] = 'Onboarding: already seeded';
      return;
    }
    $recent = array_values(array_filter($employees, fn(Employee $e) => $e->get('status')->value !== 'inactive' && !$e->get('user_id')->target_id));
    usort($recent, fn($a, $b) => strcmp($b->get('hire_date')->value, $a->get('hire_date')->value));
    $storage = $this->entityTypeManager->getStorage('hr_onboarding');
    $submitted = 0;
    foreach (array_slice($recent, 0, 100) as $i => $employee) {
      $roll = $i % 10;
      $status = $roll < 4 ? 'draft' : ($roll < 6 ? 'submitted' : ($roll < 9 ? 'approved' : 'rejected'));
      $completed = $status === 'draft' ? range(1, max(1, $i % 9)) : range(1, 10);
      $application = $storage->create([
        'tracking_number' => sprintf('ONB-SEED-%06d', $i + 1),
        'employee' => $employee->id(),
        'status' => $status,
        'current_step' => min(10, count($completed) + 1),
        'completed_steps' => implode(',', $completed),
        'submitted' => $status === 'draft' ? NULL : strtotime('-' . mt_rand(1, 30) . ' days', $this->today),
      ]);
      $application->setJson('data', [
        1 => [
          'firstName' => $employee->get('first_name')->value,
          'lastName' => $employee->get('last_name')->value,
          'dateOfBirth' => $employee->get('date_of_birth')->value,
          'maritalStatus' => 'single',
        ],
        2 => [
          'email' => $employee->get('email')->value,
          'phone' => $employee->get('phone')->value,
          'city' => 'Washington',
          'state' => 'DC',
          'country' => 'US',
        ],
      ]);
      $application->save();
      if ($status === 'submitted') {
        $title = 'Onboarding ' . $application->label() . ' – ' . $employee->label();
        $levels = ['manager', 'hr'];
        $summary = 'Ten-step onboarding submitted for review.';
        $this->approvalService->start('onboarding', 'hr_onboarding', (int) $application->id(), $employee, $levels, $title, $summary);
        $submitted++;
      }
    }
    $this->state->set('hrflow_demo.onboarding', TRUE);
    $this->log[] = sprintf('Onboarding applications: 100 (%d awaiting approval)', $submitted);
  }

  /**
   * Benefit enrollments (100).
   */
  private function seedBenefits(array $employees): void {
    if ($this->state->get('hrflow_demo.benefits')) {
      $this->log[] = 'Benefits: already seeded';
      return;
    }
    $plans = $this->entityTypeManager->getStorage('hr_benefit_plan')->loadMultiple();
    $byType = [];
    foreach ($plans as $plan) {
      $byType[$plan->get('plan_type')->value][] = $plan;
    }
    $eligible = array_values(array_filter(
      $employees,
      fn(Employee $e) => $e->get('status')->value !== 'inactive'
        && in_array($e->get('employment_type')->value, ['full_time', 'part_time'], TRUE),
    ));
    $storage = $this->entityTypeManager->getStorage('hr_benefit_enrollment');
    $count = 0;
    $demo = $this->demoEmployee('employee.demo');
    foreach (array_slice($eligible, 0, 50) as $i => $employee) {
      if ($demo && $i === 0) {
        $employee = $demo;
      }
      foreach (['medical', 'dental'] as $type) {
        $plan = $byType[$type][mt_rand(0, count($byType[$type]) - 1)];
        $coverage = ['employee_only', 'employee_only', 'employee_spouse', 'family'][mt_rand(0, 3)];
        $dependents = match ($coverage) {
          'employee_spouse' => [
            [
              'name' => 'Alex ' . $employee->get('last_name')->value,
              'relationship' => 'spouse',
              'dateOfBirth' => '1988-04-12',
            ],
          ],
          'family' => [
            [
              'name' => 'Sam ' . $employee->get('last_name')->value,
              'relationship' => 'spouse',
              'dateOfBirth' => '1987-09-30',
            ],
            [
              'name' => 'Riley ' . $employee->get('last_name')->value,
              'relationship' => 'child',
              'dateOfBirth' => '2016-06-01',
            ],
          ],
          default => [],
        };
        $multiplier = [
          'employee_only' => 1.0,
          'employee_spouse' => 2.0,
          'employee_children' => 1.8,
          'family' => 2.8,
        ][$coverage];
        $storage->create([
          'employee' => $employee->id(),
          'plan' => $plan->id(),
          'plan_type' => $type,
          'coverage_level' => $coverage,
          'dependents' => json_encode($dependents),
          'status' => 'active',
          'effective_date' => max($employee->get('hire_date')->value, date('Y') . '-01-01'),
          'monthly_cost' => round((float) $plan->get('employee_cost')->value * $multiplier, 2),
        ])->save();
        $count++;
      }
    }
    $this->state->set('hrflow_demo.benefits', TRUE);
    $this->log[] = "Benefit enrollments: $count";
  }

  /**
   * HR documents with private files.
   */
  private function seedDocuments(array $employees): void {
    if ($this->state->get('hrflow_demo.documents')) {
      $this->log[] = 'Documents: already seeded';
      return;
    }
    $directory = 'private://hrflow/seed';
    $this->fileSystem->prepareDirectory($directory, FileSystemInterface::CREATE_DIRECTORY | FileSystemInterface::MODIFY_PERMISSIONS);
    $docs = [
      ['Employee Handbook 2026', 'policy', 'all_employees', NULL],
      ['Code of Conduct', 'policy', 'all_employees', NULL],
      ['Paid Time Off Policy', 'policy', 'all_employees', NULL],
      ['Remote Work Policy', 'policy', 'all_employees', NULL],
      ['Information Security Policy', 'policy', 'all_employees', NULL],
      ['Benefits Guide 2026', 'policy', 'all_employees', NULL],
      ['Manager Guide: Performance Reviews', 'policy', 'managers', NULL],
      ['Manager Guide: Approving Leave', 'policy', 'managers', NULL],
      ['Compensation Bands (Confidential)', 'policy', 'hr_only', NULL],
      ['HR Investigations Procedure', 'policy', 'hr_only', NULL],
    ];
    foreach (['employee.demo', 'manager.demo', 'hr.demo'] as $user) {
      if ($employee = $this->demoEmployee($user)) {
        $docs[] = ['Employment Contract – ' . $employee->label(), 'contract', 'employee_and_hr', $employee];
        $docs[] = ['W-4 Tax Form – ' . $employee->label(), 'tax', 'employee_and_hr', $employee];
        $docs[] = ['Performance Review 2025 – ' . $employee->label(), 'other', 'managers', $employee];
      }
    }
    $documentStorage = $this->entityTypeManager->getStorage('hr_document');
    foreach ($docs as $i => [$title, $category, $access, $employee]) {
      $name = preg_replace('/[^a-z0-9]+/', '-', strtolower($title));
      $uri = $this->fileSystem->saveData($this->pdf($title), "$directory/$name.pdf", FileExists::Replace);
      $file = $this->entityTypeManager->getStorage('file')->create([
        'uri' => $uri,
        'filename' => "$name.pdf",
        'filemime' => 'application/pdf',
        'uid' => 1,
        'status' => 1,
      ]);
      $file->save();
      $document = $documentStorage->create([
        'title' => $title,
        'description' => 'Synthetic demonstration document.',
        'category' => $category,
        'access_level' => $access,
        'employee' => $employee?->id(),
        'file' => $file->id(),
        'version' => 1,
        'uid' => 1,
        'revision_log_message' => 'Initial version',
      ]);
      $document->save();
      $this->fileUsage->add($file, 'hrflow_document', 'hr_document', $document->id());
      if ($i === 0) {
        // Second version to demonstrate version history.
        $uri2 = $this->fileSystem->saveData($this->pdf($title . ' (v2)'), "$directory/$name-v2.pdf", FileExists::Replace);
        $file2 = $this->entityTypeManager->getStorage('file')->create([
          'uri' => $uri2,
          'filename' => "$name-v2.pdf",
          'filemime' => 'application/pdf',
          'uid' => 1,
          'status' => 1,
        ]);
        $file2->save();
        $document->setNewRevision(TRUE);
        $document->set('file', $file2->id());
        $document->set('version', 2);
        $document->setRevisionLogMessage('Updated holiday section');
        $document->save();
        $this->fileUsage->add($file2, 'hrflow_document', 'hr_document', $document->id());
      }
    }
    $this->state->set('hrflow_demo.documents', TRUE);
    $this->log[] = sprintf('Documents: %d', count($docs));
  }

  /**
   * Notifications (topped up to 300) and a seed audit entry.
   */
  private function seedNotifications(): void {
    $storage = $this->entityTypeManager->getStorage('hr_notification');
    $existing = (int) $storage->getQuery()->accessCheck(FALSE)->count()->execute();
    $uids = array_keys($this->entityTypeManager->getStorage('user')->loadByProperties(['status' => 1]));
    $uids = array_values(array_filter($uids, fn($uid) => $uid > 1));
    $messages = [
      ['Open enrollment for 2027 benefits closes on December 31.', '/benefits', 'info'],
      ['Reminder: submit your timesheet by Friday.', '/dashboard', 'info'],
      ['The Employee Handbook was updated to version 2.', '/documents', 'info'],
      ['Your leave balance for 2027 is now available.', '/leave', 'success'],
      ['Annual security awareness training is due.', '/documents', 'warning'],
    ];
    for ($i = $existing; $i < 300 && $uids; $i++) {
      [$message, $link, $type] = $messages[$i % count($messages)];
      $storage->create([
        'recipient' => $uids[$i % count($uids)],
        'message' => $message,
        'link' => $link,
        'type' => $type,
        'is_read' => $i % 3 === 0,
        'created' => strtotime('-' . ($i % 30) . ' days', $this->today),
      ])->save();
    }
    $this->auditLogger->log('system.seeded', NULL, 'Synthetic demo data generated');
    $this->log[] = 'Notifications: ' . max($existing, 300);
  }

  /**
   * Employee linked to a demo user.
   */
  private function demoEmployee(string $username): ?Employee {
    $users = $this->entityTypeManager->getStorage('user')->loadByProperties(['name' => $username]);
    if (!$users) {
      return NULL;
    }
    $employees = $this->entityTypeManager->getStorage('hr_employee')->loadByProperties(['user_id' => reset($users)->id()]);
    return $employees ? reset($employees) : NULL;
  }

  /**
   * Loads by natural key or creates.
   */
  private function findOrCreate(string $entityType, array $key, array $values): EntityInterface {
    $storage = $this->entityTypeManager->getStorage($entityType);
    $existing = $storage->loadByProperties($key);
    if ($existing) {
      return reset($existing);
    }
    $entity = $storage->create($key + $values);
    $entity->save();
    return $entity;
  }

  /**
   * Minimal single-page PDF containing a title.
   */
  private function pdf(string $title): string {
    $text = str_replace(['\\', '(', ')'], ['\\\\', '\\(', '\\)'], preg_replace('/[^\x20-\x7E]/', '-', $title));
    $stream = "BT /F1 20 Tf 72 720 Td ($text) Tj ET\nBT /F1 11 Tf 72 690 Td (HRFlow synthetic demonstration document. Not a real policy.) Tj ET";
    $objects = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
      '<< /Length ' . strlen($stream) . " >>\nstream\n$stream\nendstream",
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    ];
    $pdf = "%PDF-1.4\n";
    $offsets = [];
    foreach ($objects as $i => $object) {
      $offsets[] = strlen($pdf);
      $pdf .= ($i + 1) . " 0 obj\n$object\nendobj\n";
    }
    $xref = strlen($pdf);
    $pdf .= "xref\n0 " . (count($objects) + 1) . "\n0000000000 65535 f \n";
    foreach ($offsets as $offset) {
      $pdf .= sprintf("%010d 00000 n \n", $offset);
    }
    return $pdf . "trailer\n<< /Size " . (count($objects) + 1) . " /Root 1 0 R >>\nstartxref\n$xref\n%%EOF\n";
  }

}
