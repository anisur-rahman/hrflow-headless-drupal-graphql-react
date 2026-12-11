# Administration guide

For HR administrators and system administrators.

## Two admin areas

| Area | URL | Use it for |
| --- | --- | --- |
| HRFlow app → **Administration** | http://localhost:5174/settings | Day-to-day: users & roles, leave/benefit settings, holidays, audit log |
| Drupal admin (Gin theme + Admin Toolbar) | https://hrflow-headless.ddev.site/user/login → `/admin/hrflow` | Platform: HRFlow overview dashboard, people, permissions, modules, logs, status report |

Signing in to the Drupal site sends administrators to the HRFlow dashboard and everyone else to the React app.

## Users and roles

**Administration → Users & roles**: search accounts and assign HRFlow roles (Employee, Manager, HR Specialist, Recruiter, HR Administrator, System Administrator, Auditor). You cannot remove your own administrator role. Role definitions and permissions are listed in [SECURITY.md](SECURITY.md).

Linking a login to an employee record: set the employee's `user_id` field (one account per employee). There is no UI for this yet; use Drush, e.g. `ddev drush php:eval "\Drupal::entityTypeManager()->getStorage('hr_employee')->load(42)->set('user_id', 7)->save();"`.

## Employees and organization

* **Employees → Add employee** (HR): employee numbers are assigned automatically; salary is visible only to HR roles.
* Changing department, position, manager, salary or status writes an employment history entry automatically (salary amounts are never stored in history or audit logs).
* **Deactivate**: requires a reason; the employee's login is blocked. Reassign direct reports first.
* **Departments**: create/edit with a unique code. Positions and salary bands are created through the `savePosition` GraphQL mutation; a UI form is planned.
* Circular reporting lines are rejected.

## System settings

**Administration → System settings**:

| Setting | Effect |
| --- | --- |
| Annual / sick / personal days | Yearly entitlement (prorated by hire month in the first year) |
| Max carry-over | Unused annual days carried to next year |
| Escalation days | Pending approvals move to the next manager or HR after this many days (cron) |
| Open enrollment start/end | Benefit changes allowed for everyone in this window |
| New-hire window | Days after hire when new employees may enroll |
| Company holidays | Excluded from leave working-day counts |

API limits (`rate_limit_per_minute`, `max_query_depth`, `max_query_complexity`) are set with Drush:

```bash
ddev drush cset hrflow_core.settings rate_limit_per_minute 600 -y
```

## Approval workflows

| Process | Levels |
| --- | --- |
| Leave ≤ 10 working days | Manager |
| Leave > 10 working days | Manager → HR |
| Onboarding | Manager → HR |
| Hiring (candidate to Hired) | HR |

Employees without a manager go straight to the HR queue (users with *process hr approvals*). Nobody can approve their own request.

## Audit log

**Administration → Audit log** (HR Admin, System Admin, Auditor): who did what and when (employee changes, approvals, leave decisions, uploads, downloads, settings, role changes) with IP address. Entries cannot be edited or deleted. Filter by action prefix, e.g. `leave.` or `employee.`.

## Operations

```bash
ddev drush cron                         # escalations, notification emails
ddev drush hrflow:seed --password=...   # demo data (never in production)
ddev drush watchdog:show --type=hrflow  # API errors (details hidden from clients)
```
