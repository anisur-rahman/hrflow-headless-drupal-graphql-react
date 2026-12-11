<?php

declare(strict_types=1);

namespace Drupal\hrflow_graphql\Resolver;

use Drupal\Core\Database\Connection;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\hrflow_core\AuditLogger;
use Drupal\hrflow_core\Exception\HrflowException;
use Drupal\hrflow_core\Exception\ValidationException;
use Drupal\hrflow_employee\EmployeeService;
use Drupal\hrflow_employee\Entity\Employee;
use Drupal\hrflow_employee\HrAccess;
use Drupal\hrflow_graphql\ResolveContext;

/**
 * Employees and organization structure.
 */
final class EmployeeResolver extends ResolverBase {

  private const EMPLOYEE_INPUT = [
    'firstName' => 'first_name',
    'lastName' => 'last_name',
    'email' => 'email',
    'phone' => 'phone',
    'dateOfBirth' => 'date_of_birth',
    'gender' => 'gender',
    'hireDate' => 'hire_date',
    'employmentType' => 'employment_type',
    'status' => 'status',
    'departmentId' => 'department',
    'positionId' => 'position',
    'locationId' => 'location',
    'managerId' => 'manager',
    'salary' => 'salary',
  ];

  private const SORT = [
    'NAME' => 'last_name',
    'EMPLOYEE_NUMBER' => 'employee_number',
    'HIRE_DATE' => 'hire_date',
    'DEPARTMENT' => 'department.entity.name',
  ];

  /**
   * Headcount per organization entity, computed once per request.
   *
   * @var array<string, array<int, int>>
   */
  private array $headcounts = [];

  public function __construct(
    EntityTypeManagerInterface $entityTypeManager,
    HrAccess $hrAccess,
    private readonly EmployeeService $employeeService,
    private readonly Connection $database,
    private readonly AuditLogger $auditLogger,
  ) {
    parent::__construct($entityTypeManager, $hrAccess);
  }

  /**
   * {@inheritdoc}
   */
  public function resolvers(): array {
    return [
      'Query' => [
        'employees' => $this->employees(...),
        'employee' => fn($s, array $a, ResolveContext $c) => $this->loadAccessible('hr_employee', $a['id'], $c, 'Employee'),
        'departments' => fn() => $this->sorted('hr_department', 'name'),
        'positions' => function ($s, array $a) {
          $query = $this->query('hr_position')->sort('title');
          if (!empty($a['departmentId'])) {
            $query->condition('department', $a['departmentId']);
          }
          return array_values($this->entityTypeManager->getStorage('hr_position')->loadMultiple($query->execute()));
        },
        'locations' => fn() => $this->sorted('hr_location', 'name'),
        'organizationChart' => $this->organizationChart(...),
      ],
      'Mutation' => [
        'createEmployee' => fn($s, array $a) => $this->employeeService->create($this->employeeValues($a['input'])),
        'updateEmployee' => function ($s, array $a, ResolveContext $c) {
          $employee = $this->loadAccessible('hr_employee', $a['id'], $c, 'Employee', 'update');
          return $this->employeeService->update($employee, $this->employeeValues($a['input']));
        },
        'deactivateEmployee' => function ($s, array $a, ResolveContext $c) {
          $employee = $this->loadAccessible('hr_employee', $a['id'], $c, 'Employee', 'update');
          return $this->employeeService->deactivate($employee, $a['terminationDate'], $a['reason']);
        },
        'saveDepartment' => fn($s, array $a, ResolveContext $c) => $this->saveOrg('hr_department', $a, $c, [
          'name' => 'name', 'code' => 'code', 'description' => 'description', 'parentId' => 'parent', 'headId' => 'head',
        ]),
        'savePosition' => fn($s, array $a, ResolveContext $c) => $this->saveOrg('hr_position', $a, $c, [
          'title' => 'title', 'code' => 'code', 'grade' => 'grade', 'departmentId' => 'department', 'salaryMin' => 'salary_min', 'salaryMax' => 'salary_max',
        ]),
      ],
      'Employee' => [
        'fullName' => fn(Employee $e) => $e->getFullName(),
        'directReports' => function (Employee $e, array $a, ResolveContext $c) {
          $ids = $this->query('hr_employee')->condition('manager', $e->id())->condition('status', 'inactive', '<>')->sort('last_name')->execute();
          return array_values(array_filter(
            $this->entityTypeManager->getStorage('hr_employee')->loadMultiple($ids),
            fn($r) => $r->access('view', $c->account),
          ));
        },
        'history' => function (Employee $e, array $a, ResolveContext $c) {
          $ids = $this->query('hr_employment_history')->condition('employee', $e->id())->sort('effective_date', 'DESC')->sort('id', 'DESC')->execute();
          return array_values(array_filter(
            $this->entityTypeManager->getStorage('hr_employment_history')->loadMultiple($ids),
            fn($h) => $h->access('view', $c->account),
          ));
        },
        'hasAccount' => fn(Employee $e) => !$e->get('user_id')->isEmpty(),
        'canEdit' => fn(Employee $e, array $a, ResolveContext $c) => $e->access('update', $c->account),
        'canViewSensitive' => fn(Employee $e, array $a, ResolveContext $c) => $this->hrAccess->canViewSensitive($c->account, (int) $e->id()),
      ],
      'Position' => [
        'salaryMin' => fn($p, array $a, ResolveContext $c) => $c->account->hasPermission('view sensitive employee data') && $p->get('salary_min')->value !== NULL ? (float) $p->get('salary_min')->value : NULL,
        'salaryMax' => fn($p, array $a, ResolveContext $c) => $c->account->hasPermission('view sensitive employee data') && $p->get('salary_max')->value !== NULL ? (float) $p->get('salary_max')->value : NULL,
      ],
      'Department' => [
        'headcount' => fn($d) => $this->headcount('department', (int) $d->id()),
      ],
      'Location' => [
        'headcount' => fn($l) => $this->headcount('location', (int) $l->id()),
      ],
    ];
  }

  /**
   * Query.employees: filtered, sorted, paginated and scoped to visibility.
   */
  private function employees($source, array $args, ResolveContext $context): array {
    $filter = $args['filter'] ?? [];
    $query = $this->query('hr_employee');
    $this->scopeToVisible($query, 'id', $context);
    if (!empty($filter['search'])) {
      $term = trim($filter['search']);
      $or = $query->orConditionGroup()
        ->condition('first_name', $term, 'CONTAINS')
        ->condition('last_name', $term, 'CONTAINS')
        ->condition('email', $term, 'CONTAINS')
        ->condition('employee_number', $term, 'CONTAINS');
      $query->condition($or);
    }
    foreach (['departmentId' => 'department', 'locationId' => 'location', 'managerId' => 'manager'] as $key => $field) {
      if (!empty($filter[$key])) {
        $query->condition($field, $filter[$key]);
      }
    }
    foreach (['status' => 'status', 'employmentType' => 'employment_type'] as $key => $field) {
      if (!empty($filter[$key])) {
        $query->condition($field, self::enumIn($filter[$key]));
      }
    }
    $direction = ($args['direction'] ?? 'ASC') === 'DESC' ? 'DESC' : 'ASC';
    $query->sort(self::SORT[$args['sort'] ?? 'NAME'] ?? 'last_name', $direction)->sort('first_name', $direction)->sort('id');
    return $this->page('hr_employee', $query, $args);
  }

  /**
   * Query.organizationChart: flat list, the client builds the tree.
   */
  private function organizationChart($source, array $args, ResolveContext $context): array {
    $query = $this->database->select('hr_employee', 'e');
    $query->leftJoin('hr_position', 'p', 'p.id = e.position');
    $query->leftJoin('hr_department', 'd', 'd.id = e.department');
    $query->fields('e', ['id', 'first_name', 'last_name', 'manager']);
    $query->addField('p', 'title', 'title');
    $query->addField('d', 'name', 'department');
    $query->condition('e.status', 'inactive', '<>');
    $visible = $this->hrAccess->visibleEmployeeIds($context->account);
    if ($visible !== NULL) {
      $query->condition('e.id', $visible ?: [0], 'IN');
    }
    $rows = $query->orderBy('e.last_name')->execute()->fetchAll();
    $ids = array_map(fn($r) => (int) $r->id, $rows);
    $reportCount = array_count_values(array_map(fn($r) => (int) $r->manager, $rows));
    return array_map(fn($r) => [
      'id' => (string) $r->id,
      'name' => $r->first_name . ' ' . $r->last_name,
      'title' => $r->title,
      'department' => $r->department,
      // Hide managers outside the visible set so the client sees roots.
      'managerId' => $r->manager && in_array((int) $r->manager, $ids, TRUE) ? (string) $r->manager : NULL,
      'directReportCount' => $reportCount[(int) $r->id] ?? 0,
    ], $rows);
  }

  /**
   * Converts EmployeeInput into field values.
   */
  private function employeeValues(array $input): array {
    $values = self::mapInput($input, self::EMPLOYEE_INPUT, ['employmentType', 'status']);
    foreach (['email', 'first_name', 'last_name'] as $field) {
      if (isset($values[$field])) {
        $values[$field] = trim((string) $values[$field]);
      }
    }
    if (isset($values['salary']) && $values['salary'] < 0) {
      throw new ValidationException(['salary' => 'Salary cannot be negative.']);
    }
    return $values;
  }

  /**
   * Creates or updates a department/position.
   */
  private function saveOrg(string $entityType, array $args, ResolveContext $context, array $map) {
    $this->requirePermission($context, 'manage organization');
    $storage = $this->entityTypeManager->getStorage($entityType);
    $entity = empty($args['id']) ? $storage->create() : $this->loadAccessible($entityType, $args['id'], $context);
    foreach (self::mapInput($args['input'], $map) as $field => $value) {
      $entity->set($field, $value === '' ? NULL : $value);
    }
    if ($entityType === 'hr_department' && $entity->id() && (string) $entity->get('parent')->target_id === (string) $entity->id()) {
      throw new ValidationException(['parentId' => 'A department cannot be its own parent.']);
    }
    if ($entityType === 'hr_position' && $entity->get('salary_min')->value !== NULL && $entity->get('salary_max')->value !== NULL
      && (float) $entity->get('salary_min')->value > (float) $entity->get('salary_max')->value) {
      throw new ValidationException(['salaryMax' => 'Maximum must be greater than minimum.']);
    }
    ValidationException::assertValid($entity->validate());
    $isNew = $entity->isNew();
    $entity->save();
    $this->auditLogger->log($entityType . ($isNew ? '.created' : '.updated'), $entity, ($isNew ? 'Created ' : 'Updated ') . $entity->label());
    return $entity;
  }

  /**
   * All entities of a type sorted by a field.
   */
  private function sorted(string $entityType, string $field): array {
    $ids = $this->query($entityType)->sort($field)->execute();
    return array_values($this->entityTypeManager->getStorage($entityType)->loadMultiple($ids));
  }

  /**
   * Active headcount per department/location (single grouped query).
   */
  private function headcount(string $field, int $id): int {
    if (!isset($this->headcounts[$field])) {
      $query = $this->database->select('hr_employee', 'e');
      $query->addField('e', $field, 'ref');
      $query->addExpression('COUNT(e.id)', 'total');
      $query->condition('e.status', 'inactive', '<>')->isNotNull("e.$field")->groupBy("e.$field");
      $this->headcounts[$field] = array_map('intval', $query->execute()->fetchAllKeyed());
    }
    return $this->headcounts[$field][$id] ?? 0;
  }

}
