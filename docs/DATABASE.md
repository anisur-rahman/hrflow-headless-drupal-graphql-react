# Data model

All HR data is stored in custom Drupal content entities (one base table each; `hr_document` also has a revision table). Entity references are real foreign-key style integer columns, so reports run as SQL aggregates.

## Entity relationship diagram

```mermaid
erDiagram
  USER ||--o| HR_EMPLOYEE : "logs in as"
  HR_DEPARTMENT ||--o{ HR_DEPARTMENT : parent
  HR_DEPARTMENT ||--o{ HR_POSITION : has
  HR_EMPLOYEE }o--|| HR_DEPARTMENT : "works in"
  HR_EMPLOYEE }o--|| HR_POSITION : holds
  HR_EMPLOYEE }o--|| HR_LOCATION : "based at"
  HR_EMPLOYEE }o--o| HR_EMPLOYEE : "reports to"
  HR_DEPARTMENT }o--o| HR_EMPLOYEE : "headed by"
  HR_EMPLOYEE ||--o{ HR_EMPLOYMENT_HISTORY : has
  HR_EMPLOYEE ||--o{ HR_LEAVE_REQUEST : requests
  HR_EMPLOYEE ||--o{ HR_LEAVE_BALANCE : has
  HR_EMPLOYEE ||--o{ HR_ONBOARDING : completes
  HR_EMPLOYEE ||--o{ HR_BENEFIT_ENROLLMENT : enrolls
  HR_BENEFIT_PLAN ||--o{ HR_BENEFIT_ENROLLMENT : covers
  HR_EMPLOYEE ||--o{ HR_DOCUMENT : owns
  HR_DOCUMENT }o--|| FILE : "current file"
  HR_JOB_POSTING ||--o{ HR_JOB_APPLICATION : receives
  HR_JOB_POSTING }o--o| HR_DEPARTMENT : for
  HR_JOB_APPLICATION }o--o| FILE : resume
  HR_APPROVAL }o--o| HR_EMPLOYEE : requester
  HR_APPROVAL }o--o| HR_EMPLOYEE : "current approver"
  HR_APPROVAL ||--|| TARGET : "leave / onboarding / hire"
  HR_NOTIFICATION }o--|| USER : recipient
  HR_AUDIT_LOG }o--o| USER : actor
```

## Entities

| Entity (table) | Key fields | Notes |
| --- | --- | --- |
| `hr_employee` | employee_number (unique, `EMP-00001`), first/last name, email (unique), phone*, date_of_birth*, gender*, salary*, hire/termination date, employment_type, status, department, position, location, manager, user_id (unique) | *Sensitive fields: field-level access. `manager` has the `HrNoCircularManager` constraint. |
| `hr_department` | name, code (unique), description, parent, head | Hierarchy via `parent` |
| `hr_position` | title, code (unique), grade, department, salary_min/max | Salary band visible to HR only |
| `hr_location` | name, address, city, state, country, timezone, lat/long | |
| `hr_employment_history` | employee, change_type (hire, promotion, transfer, manager_change, compensation, status_change, termination), effective_date, from/to position & department | Written by `EmployeeHooks` on insert/update; compensation entries never store amounts |
| `hr_leave_request` | employee, leave_type, start/end date, days (working days), reason, status, decision_comment, decided_by, decided | |
| `hr_leave_balance` | employee, leave_type, year, entitled, used, pending | Created lazily with prorated entitlement + carry-over |
| `hr_approval` | type, title, summary, target_type/target_id, requester, requester_uid, status, levels (JSON), current_level, approver, approver_role, assigned, history (JSON), decided | State machine: pending → approved / rejected / cancelled |
| `hr_job_posting` | reference (unique), title, description, department, position, location, hiring_manager, employment_type, status, openings, closing_date, salary range | |
| `hr_job_application` | job, candidate_name, email, phone, source, stage, rating, interview_at, interviewer, notes, resume (file), stage_history (JSON), hire_pending | Duplicate (job, email) rejected |
| `hr_onboarding` | tracking_number (unique), employee, status, current_step, completed_steps, data (JSON by step), submitted | |
| `hr_benefit_plan` | name, plan_type, provider, employee/employer cost, eligible_types, min_tenure_days, active | |
| `hr_benefit_enrollment` | employee, plan, plan_type, coverage_level, dependents (JSON), status, effective/end date, monthly_cost | One active enrollment per plan type |
| `hr_document` (+ `hr_document_revision`) | title, description, category, access_level, employee, file, version, uid, revision log | New file → new revision |
| `hr_notification` | recipient (user), message, link, type, is_read | |
| `hr_audit_log` | uid, action, target_type, target_id, message, details (JSON), ip, created | Append-only (update/delete forbidden by access handler) |

All entities have `created`/`changed` timestamps (`HrEntityBase`).

## Integrity and concurrency

* **Unique constraints:** employee number, email, user link, department/position codes, requisition numbers and tracking numbers use Drupal's `UniqueField` constraint, checked on every save.
* **Row locks:** `ApprovalService::decide()` and `LeaveService` lock the approval and balance rows (`SELECT … FOR UPDATE`) inside a transaction, so two approvers or two concurrent requests cannot double-spend a balance.
* **Overlaps:** leave requests overlapping a pending/approved request of the same employee are rejected.
* **Cycles:** the manager constraint walks the chain upward and rejects cycles; `HrAccess` additionally caps traversal depth.

## Configuration (`hrflow_core.settings`)

`annual_leave_days`, `sick_leave_days`, `personal_leave_days`, `carry_over_max_days`, `escalation_days`, `holidays[]`, `open_enrollment_start/end`, `new_hire_enrollment_days`, `rate_limit_per_minute`, `max_query_depth`, `max_query_complexity`. Editable from the React administration page (`updateSystemSettings`) or Drush.
