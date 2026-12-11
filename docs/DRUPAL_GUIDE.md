# Drupal guide

## Custom entities

Entities extend `HrEntityBase` (timestamps, typed helpers, field factory helpers) and are declared with PHP attributes:

```php
#[ContentEntityType(
  id: 'hr_leave_request',
  label: new TranslatableMarkup('Leave request'),
  entity_keys: ['id' => 'id', 'uuid' => 'uuid', 'label' => 'reason'],
  handlers: ['access' => EmployeeOwnedAccessControlHandler::class, 'views_data' => EntityViewsData::class],
  base_table: 'hr_leave_request',
  admin_permission: 'manage leave',
)]
final class LeaveRequest extends HrEntityBase { ... }
```

No forms or routes are generated: the React app is the UI. `views_data` lets site builders inspect entities with Views in the Drupal admin.

## Access control

| Layer | Implementation |
| --- | --- |
| Route | `/graphql` requires the CSRF header token; `GraphqlServer` requires *access hrflow api* for every root field except `viewer` |
| Record | `HrAccess::visibleEmployeeIds()` (self, reports, manager chain) used by `EmployeeAccessControlHandler`, `EmployeeOwnedAccessControlHandler` and list resolvers |
| Field | `EmployeeAccessControlHandler::checkFieldAccess()` hides `salary`, `date_of_birth`, `gender`, `phone`; the default GraphQL resolver checks field access on every entity field |
| Workflow | Services (`ApprovalService::canDecide()`, `LeaveService::cancel()`, `RecruitmentService` transitions) enforce who may change what and when |
| Audit | `AuditLogger` writes append-only entries; the audit entity's access handler forbids update/delete |

## Services and dependency injection

Services are registered with their class name as id and `autowire: true`, plus a short alias:

```yaml
services:
  _defaults:
    autowire: true
  Drupal\hrflow_leave\LeaveService: ~
  hrflow_leave.service: '@Drupal\hrflow_leave\LeaveService'
```

Controllers use `AutowireTrait`; hook classes (`src/Hook/*`, `#[Hook('cron')]`) are autowired automatically; Drush commands use Drush's `AutowireTrait`.

## Events

`ApprovalService` dispatches `ApprovalDecidedEvent` when a request reaches a final decision. Leave, recruitment and onboarding subscribe and apply the outcome to their own entities in the same transaction. Adding a new approvable process means: create the target entity, call `ApprovalService::start()`, subscribe to the event.

## Plugins

* `HrNoCircularManager` validation constraint (`#[Constraint]` attribute + validator with DI).
* `hrflow_notification_mail` queue worker (`#[QueueWorker]`, processed on cron).

## Hooks

* `EmployeeHooks::insert/update` (`hr_employee_insert`, `hr_employee_update`) write employment history.
* `ApprovalHooks::cron` escalates overdue approvals.
* `CoreHooks::mail` builds notification emails.

## Adding a GraphQL field

1. Add it to `schema.graphqls`.
2. If it maps 1:1 to an entity field (camelCase → snake_case), the default resolver handles it, including field access, enum casing and reference batching.
3. Otherwise add a resolver in the matching `Resolver/*Resolver.php` (`'Type' => ['field' => fn(...) => ...]`).
4. Run `npm run codegen` in `frontend/` and add a kernel test.

## Configuration management

Module configuration (roles, settings, schema) ships in `config/install`. For site-specific changes use `drush cex`/`cim` with `config_sync_directory = ../config/sync`.

## Coding standards

```bash
ddev composer phpcs     # Drupal + DrupalPractice
ddev composer phpstan   # level 5
ddev exec vendor/bin/phpunit -c phpunit.xml.dist
```
