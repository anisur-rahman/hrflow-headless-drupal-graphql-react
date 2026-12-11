<?php

declare(strict_types=1);

namespace Drupal\hrflow_graphql\Resolver;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\hrflow_core\Exception\HrflowException;
use Drupal\hrflow_core\Notifier;
use Drupal\hrflow_employee\HrAccess;
use Drupal\hrflow_graphql\ResolveContext;
use Drupal\user\PermissionHandlerInterface;

/**
 * Viewer, global search and notifications.
 */
final class ViewerResolver extends ResolverBase {

  public function __construct(
    EntityTypeManagerInterface $entityTypeManager,
    HrAccess $hrAccess,
    private readonly PermissionHandlerInterface $permissionHandler,
    private readonly Notifier $notifier,
  ) {
    parent::__construct($entityTypeManager, $hrAccess);
  }

  /**
   * {@inheritdoc}
   */
  public function resolvers(): array {
    return [
      'Query' => [
        'viewer' => fn($s, array $a, ResolveContext $c) => $c->account->isAuthenticated() ? $this->viewer($c) : NULL,
        'search' => $this->search(...),
        'notifications' => function ($s, array $a, ResolveContext $c) {
          $query = $this->query('hr_notification')->condition('recipient', $c->account->id())->sort('created', 'DESC')->sort('id', 'DESC');
          if (!empty($a['unreadOnly'])) {
            $query->condition('is_read', 0);
          }
          $page = $this->page('hr_notification', $query, $a);
          unset($page['offset'], $page['limit']);
          $page['unread'] = $this->unread($c);
          return $page;
        },
      ],
      'Mutation' => [
        'markNotificationRead' => function ($s, array $a, ResolveContext $c) {
          $notification = $this->loadAccessible('hr_notification', $a['id'], $c, 'Notification', 'update');
          $notification->set('is_read', TRUE)->save();
          return $notification;
        },
        'markAllNotificationsRead' => function ($s, array $a, ResolveContext $c) {
          $storage = $this->entityTypeManager->getStorage('hr_notification');
          $ids = $this->query('hr_notification')->condition('recipient', $c->account->id())->condition('is_read', 0)->execute();
          foreach ($storage->loadMultiple($ids) as $notification) {
            $notification->set('is_read', TRUE)->save();
          }
          return count($ids);
        },
        'updateNotificationPreferences' => function ($s, array $a, ResolveContext $c) {
          $this->notifier->setEmailEnabled((int) $c->account->id(), (bool) $a['emailNotifications']);
          return $this->viewer($c);
        },
      ],
      'Notification' => [
        'read' => fn($n) => (bool) $n->get('is_read')->value,
        'createdAt' => fn($n) => self::iso($n->get('created')->value),
      ],
    ];
  }

  /**
   * Builds the viewer payload.
   */
  private function viewer(ResolveContext $context): array {
    $account = $context->account;
    $permissions = [];
    foreach ($this->permissionHandler->getPermissions() as $name => $definition) {
      if (str_starts_with($definition['provider'], 'hrflow_') && $account->hasPermission($name)) {
        $permissions[] = $name;
      }
    }
    sort($permissions);
    return [
      'id' => (string) $account->id(),
      'name' => $account->getDisplayName(),
      'email' => $account->getEmail(),
      'roles' => array_values(array_diff($account->getRoles(), ['authenticated'])),
      'permissions' => $permissions,
      'employee' => $context->buffer->load('hr_employee', $this->hrAccess->employeeIdFor($account)),
      'emailNotifications' => $this->notifier->emailEnabled((int) $account->id()),
      'unreadNotifications' => $this->unread($context),
    ];
  }

  /**
   * Unread notification count.
   */
  private function unread(ResolveContext $context): int {
    return (int) $this->query('hr_notification')->condition('recipient', $context->account->id())->condition('is_read', 0)->count()->execute();
  }

  /**
   * Global search across modules, respecting access.
   */
  private function search($source, array $args, ResolveContext $context): array {
    $term = trim($args['term']);
    if (mb_strlen($term) < 2) {
      throw new HrflowException('Enter at least two characters.', HrflowException::BAD_REQUEST);
    }
    $limit = max(1, min(25, (int) $args['limit']));
    $results = [];

    $query = $this->query('hr_employee');
    $this->scopeToVisible($query, 'id', $context);
    $or = $query->orConditionGroup()
      ->condition('first_name', $term, 'CONTAINS')
      ->condition('last_name', $term, 'CONTAINS')
      ->condition('email', $term, 'CONTAINS')
      ->condition('employee_number', $term, 'CONTAINS');
    $ids = $query->condition($or)->sort('last_name')->range(0, $limit)->execute();
    foreach ($this->entityTypeManager->getStorage('hr_employee')->loadMultiple($ids) as $employee) {
      $results[] = [
        'type' => 'employee',
        'id' => (string) $employee->id(),
        'title' => $employee->label(),
        'subtitle' => $employee->get('position')->entity?->label() ?? $employee->get('employee_number')->value,
        'url' => '/employees/' . $employee->id(),
      ];
    }

    if ($context->account->hasPermission('manage recruitment') || $context->account->hasPermission('view job postings')) {
      $query = $this->query('hr_job_posting')->condition('title', $term, 'CONTAINS')->range(0, $limit);
      if (!$context->account->hasPermission('manage recruitment')) {
        $query->condition('status', 'open');
      }
      foreach ($this->entityTypeManager->getStorage('hr_job_posting')->loadMultiple($query->execute()) as $job) {
        $results[] = [
          'type' => 'job',
          'id' => (string) $job->id(),
          'title' => $job->label(),
          'subtitle' => $job->get('reference')->value,
          'url' => '/recruitment/jobs?job=' . $job->id(),
        ];
      }
    }

    $ids = $this->query('hr_document')->condition('title', $term, 'CONTAINS')->range(0, $limit * 3)->execute();
    foreach ($this->entityTypeManager->getStorage('hr_document')->loadMultiple($ids) as $document) {
      if ($document->access('view', $context->account) && count($results) < $limit * 3) {
        $results[] = [
          'type' => 'document',
          'id' => (string) $document->id(),
          'title' => $document->label(),
          'subtitle' => $document->get('category')->value,
          'url' => '/documents?doc=' . $document->id(),
        ];
      }
    }
    return $results;
  }

}
