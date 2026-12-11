# Architecture

## Overview

```mermaid
flowchart TB
  user([Employee / Manager / HR])
  subgraph client[React 19 SPA]
    ui[Pages & components<br/>MUI 7]
    forms[React Hook Form + Zod]
    apollo[Apollo Client<br/>normalized cache]
    zustand[Zustand<br/>UI preferences only]
  end
  subgraph edge[Single origin]
    vite[Vite dev proxy]
    cf[CloudFront + WAF]
  end
  subgraph drupal[Drupal 11]
    ctrl[GraphqlController<br/>rate limit · body checks]
    server[GraphqlServer<br/>SDL · auth guard · depth/complexity]
    resolvers[Resolver providers<br/>per domain]
    services[Domain services<br/>LeaveService · ApprovalService · ...]
    access[HrAccess · entity access handlers]
    events[ApprovalDecidedEvent subscribers]
    entities[(Content entities)]
    audit[AuditLogger · Notifier · Queue]
  end
  user --> ui --> forms --> apollo
  apollo -->|POST /graphql + X-CSRF-Token| vite & cf
  vite & cf --> ctrl --> server --> resolvers --> services
  resolvers --> access
  services --> access
  services --> entities
  services --> events --> services
  services --> audit
```

### Request lifecycle (leave approval)

```mermaid
sequenceDiagram
  autonumber
  participant M as Manager (React)
  participant A as Apollo Client
  participant G as /graphql
  participant AS as ApprovalService
  participant DB as MariaDB
  participant LS as LeaveSubscriber / LeaveService
  participant N as Notifier
  M->>A: approve(comment)
  A->>G: mutation approveLeaveRequest (cookie + X-CSRF-Token)
  G->>G: auth guard, depth/complexity, rate limit
  G->>AS: decide(id, approve, comment)
  AS->>DB: BEGIN; SELECT ... FOR UPDATE (approval)
  AS->>AS: canDecide? (assigned approver, no self-approval)
  AS->>LS: dispatch ApprovalDecidedEvent (final level)
  LS->>DB: SELECT ... FOR UPDATE (balance); pending -= d; used += d
  LS->>DB: request.status = approved
  AS->>N: notify requester (in-app + queued email)
  AS->>DB: audit log entry; COMMIT
  G-->>A: LeaveRequest { status: APPROVED }
  A-->>M: cache updated, toast
```

## Backend modules

| Module | Responsibility |
| --- | --- |
| `hrflow_core` | `HrEntityBase`, settings config, `AuditLogger` (append-only), `Notifier` + mail queue worker, exceptions, health endpoint |
| `hrflow_employee` | Employee, department, position, location, employment history entities; `HrAccess` (who can see whom); `EmployeeService`; circular-manager constraint; history hooks |
| `hrflow_approval` | `ApprovalRequest` entity, multi-level `ApprovalService`, delegation, escalation cron, `ApprovalDecidedEvent` |
| `hrflow_leave` | Leave request/balance entities, `BusinessDayCalculator`, `LeaveService` (accrual, overlap, row-locked balance updates), approval subscriber |
| `hrflow_recruitment` | Job postings, applications, stage transition rules, hiring approval subscriber |
| `hrflow_onboarding` | Onboarding application, server-side step validator, two-level approval |
| `hrflow_benefits` | Plans, enrollments, eligibility rules, enrollment windows |
| `hrflow_document` | Revisionable HR documents, upload service (MIME sniffing), access-checked download controller |
| `hrflow_reporting` | SQL aggregate reports scoped to visible employees |
| `hrflow_graphql` | SDL schema, server, resolvers, batching, controller |
| `hrflow_security` | Roles/permissions config, security headers subscriber |
| `hrflow_admin` | Gin admin theme, Admin Toolbar Tools, HRFlow overview dashboard at `/admin/hrflow` |
| `hrflow_demo` | Idempotent synthetic data seeder (`drush hrflow:seed`) |

Dependency direction: `core ← employee ← approval ← leave/recruitment/onboarding`, everything ← `graphql` ← `security` ← `demo`. Domain modules never depend on the API layer.

## Design principles

1. **Thin resolvers, rich services.** Resolvers translate GraphQL ↔ PHP; business rules live in services that are unit/kernel tested without HTTP.
2. **One source of authorization truth.** `HrAccess` answers "may X see Y"; entity access handlers and list queries both use it, so single-record access and list results never disagree.
3. **Transactions around state changes.** Approvals and balances use `SELECT … FOR UPDATE` inside a transaction; event subscribers run inside the same transaction so a failure rolls back the decision.
4. **Fail closed.** Inaccessible records return `NOT_FOUND`; restricted fields resolve to `null`; unexpected errors return a generic message and are logged.
5. **Schema as contract.** The SDL is versioned with the code; CI fails if generated frontend types drift.

## Frontend structure

See [REACT_GUIDE.md](REACT_GUIDE.md). Highlights: route-level code splitting, Apollo for server state, typed documents from codegen, React Hook Form + Zod schemas that mirror server validation, and reusable `DataTable`, `ChartCard`, form fields and dialogs.

## Environments

| | Local | Staging / production |
| --- | --- | --- |
| Drupal | DDEV (nginx-fpm, PHP 8.3) | ECS Fargate (Apache, PHP 8.3, ARM64) |
| Database | DDEV MariaDB 10.11 | RDS MariaDB 10.11 (Multi-AZ in prod) |
| Cache | Database | ElastiCache Redis (TLS) |
| Private files | `backend/private` | EFS access point |
| SPA | Vite dev server :5174 | S3 + CloudFront |
| Mail | Mailpit (`ddev mailpit`) | SMTP / SES |
| `HRFLOW_ENV` | development | staging / production (introspection disabled in production) |
