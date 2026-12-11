<?php

declare(strict_types=1);

namespace Drupal\hrflow_graphql\Resolver;

use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\hrflow_core\AuditLogger;
use Drupal\hrflow_core\Exception\HrflowException;
use Drupal\hrflow_core\Exception\ValidationException;
use Drupal\hrflow_employee\HrAccess;
use Drupal\hrflow_graphql\ResolveContext;
use Drupal\user\UserInterface;

/**
 * Audit log, user/role administration and system settings.
 */
final class AdminResolver extends ResolverBase {

  /**
   * Roles that HRFlow administrators may assign.
   */
  private const ASSIGNABLE_ROLES = [
    'employee',
    'manager',
    'hr_specialist',
    'recruiter',
    'hr_admin',
    'auditor',
    'system_admin',
  ];

  private const SETTINGS = [
    'annualLeaveDays' => 'annual_leave_days',
    'sickLeaveDays' => 'sick_leave_days',
    'personalLeaveDays' => 'personal_leave_days',
    'carryOverMaxDays' => 'carry_over_max_days',
    'escalationDays' => 'escalation_days',
    'openEnrollmentStart' => 'open_enrollment_start',
    'openEnrollmentEnd' => 'open_enrollment_end',
    'newHireEnrollmentDays' => 'new_hire_enrollment_days',
  ];

  public function __construct(
    EntityTypeManagerInterface $entityTypeManager,
    HrAccess $hrAccess,
    private readonly ConfigFactoryInterface $configFactory,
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
        'auditLogs' => function ($s, array $a, ResolveContext $c) {
          $this->requirePermission($c, 'view audit log');
          $query = $this->query('hr_audit_log')->sort('id', 'DESC');
          if (!empty($a['action'])) {
            $query->condition('action', trim($a['action']), 'STARTS_WITH');
          }
          return $this->page('hr_audit_log', $query, $a);
        },
        'systemUsers' => function ($s, array $a, ResolveContext $c) {
          $this->requirePermission($c, 'administer hrflow');
          $query = $this->entityTypeManager->getStorage('user')->getQuery()->accessCheck(FALSE)->condition('uid', 0, '>')->sort('name');
          if (!empty($a['search'])) {
            $or = $query->orConditionGroup()->condition('name', trim($a['search']), 'CONTAINS')->condition('mail', trim($a['search']), 'CONTAINS');
            $query->condition($or);
          }
          return $this->page('user', $query, $a);
        },
        'roles' => function ($s, array $a, ResolveContext $c) {
          $this->requirePermission($c, 'administer hrflow');
          $roles = [];
          foreach ($this->entityTypeManager->getStorage('user_role')->loadMultiple(self::ASSIGNABLE_ROLES) as $role) {
            $roles[] = ['id' => $role->id(), 'label' => $role->label()];
          }
          return $roles;
        },
        'systemSettings' => function ($s, array $a, ResolveContext $c) {
          $this->requirePermission($c, 'administer hrflow', 'manage leave', 'manage benefits');
          return $this->settings();
        },
      ],
      'Mutation' => [
        'assignRoles' => $this->assignRoles(...),
        'updateSystemSettings' => $this->updateSettings(...),
      ],
      'AuditLog' => [
        'actor' => fn($l) => $l->get('uid')->entity?->getDisplayName() ?? 'System',
        'createdAt' => fn($l) => self::iso($l->get('created')->value),
      ],
      'SystemUser' => [
        'id' => fn(UserInterface $u) => (string) $u->id(),
        'name' => fn(UserInterface $u) => $u->getAccountName(),
        'email' => fn(UserInterface $u) => $u->getEmail(),
        'roles' => fn(UserInterface $u) => array_values(array_diff($u->getRoles(), ['authenticated'])),
        'active' => fn(UserInterface $u) => $u->isActive(),
        'lastAccess' => fn(UserInterface $u) => self::iso($u->getLastAccessedTime()),
        'employee' => fn(UserInterface $u, array $a, ResolveContext $c) => $c->buffer->load('hr_employee', $this->hrAccess->employeeIdFor($u)),
      ],
    ];
  }

  /**
   * Mutation.assignRoles.
   */
  private function assignRoles($source, array $args, ResolveContext $context): UserInterface {
    $this->requirePermission($context, 'administer hrflow');
    /** @var \Drupal\user\UserInterface|null $user */
    $user = $this->entityTypeManager->getStorage('user')->load((int) $args['userId']);
    if (!$user || $user->id() == 1) {
      throw HrflowException::notFound('User');
    }
    $invalid = array_diff($args['roles'], self::ASSIGNABLE_ROLES);
    if ($invalid) {
      throw new ValidationException(['roles' => 'Unknown role: ' . implode(', ', $invalid)]);
    }
    if ((int) $user->id() === (int) $context->account->id() && !in_array('system_admin', $args['roles'], TRUE) && $user->hasRole('system_admin')) {
      throw new ValidationException(['roles' => 'You cannot remove your own administrator role.']);
    }
    foreach (self::ASSIGNABLE_ROLES as $role) {
      in_array($role, $args['roles'], TRUE) ? $user->addRole($role) : $user->removeRole($role);
    }
    $user->save();
    $this->auditLogger->log('user.roles', $user, 'Changed roles of ' . $user->getAccountName(), ['roles' => array_values($args['roles'])]);
    return $user;
  }

  /**
   * Mutation.updateSystemSettings.
   */
  private function updateSettings($source, array $args, ResolveContext $context): array {
    $this->requirePermission($context, 'administer hrflow');
    $input = $args['input'];
    $errors = [];
    foreach ([
      'annualLeaveDays',
      'sickLeaveDays',
      'personalLeaveDays',
      'carryOverMaxDays',
      'escalationDays',
      'newHireEnrollmentDays',
    ] as $key) {
      if (isset($input[$key]) && ($input[$key] < 0 || $input[$key] > 365)) {
        $errors[$key] = 'Enter a value between 0 and 365.';
      }
    }
    foreach (['openEnrollmentStart', 'openEnrollmentEnd'] as $key) {
      if (!empty($input[$key]) && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $input[$key])) {
        $errors[$key] = 'Use the YYYY-MM-DD format.';
      }
    }
    foreach ($input['holidays'] ?? [] as $i => $holiday) {
      if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $holiday['date']) || trim($holiday['name']) === '') {
        $errors["holidays.$i"] = 'Each holiday needs a valid date and a name.';
      }
    }
    ValidationException::throwIf($errors);
    $config = $this->configFactory->getEditable('hrflow_core.settings');
    foreach (self::SETTINGS as $key => $name) {
      if (array_key_exists($key, $input) && $input[$key] !== NULL) {
        $config->set($name, $input[$key]);
      }
    }
    if (isset($input['holidays'])) {
      $holidays = array_map(fn($h) => ['date' => $h['date'], 'name' => trim($h['name'])], $input['holidays']);
      usort($holidays, fn($a, $b) => strcmp($a['date'], $b['date']));
      $config->set('holidays', $holidays);
    }
    $config->save();
    $this->auditLogger->log('settings.updated', NULL, 'Updated HRFlow settings', ['keys' => array_keys($input)]);
    return $this->settings();
  }

  /**
   * Current settings in API shape.
   */
  private function settings(): array {
    $config = $this->configFactory->get('hrflow_core.settings');
    $settings = [];
    foreach (self::SETTINGS as $key => $name) {
      $settings[$key] = $config->get($name);
    }
    $settings['holidays'] = $config->get('holidays') ?? [];
    return $settings;
  }

}
