# Implementation plan

HRFlow was built in twelve phases, from a minimal starter (one generic Drupal controller and a single-file React page) to the decoupled application in this repository. Each phase ended with automated verification before the next one started.

| # | Phase | Scope | Exit criteria |
| --- | --- | --- | --- |
| 1 | Review & environment | Audit the starter, verify Docker/DDEV/Node, define architecture and data model | Issues documented; DDEV project boots |
| 2 | Drupal foundation & data model | Composer project, settings without secrets, 16 typed content entities across domain modules, access handlers, validation constraints | Modules install cleanly; entity schema created |
| 3 | GraphQL API | SDL contract, resolver providers, auth guard, field-level access, batching, limits, error codes | API smoke tests pass for every role |
| 4 | React foundation | Vite + TS strict, MUI tokens, router, Apollo + CSRF, codegen, layout, reusable components | Build, lint and typecheck clean |
| 5 | Authentication & RBAC | Drupal JSON login, session cookie + CSRF header, seven roles, protected routes, permission-aware UI | Unauthorized access tests pass |
| 6 | Employees & organization | Directory, CRUD, history, deactivation, departments, positions, locations, org chart | Employee CRUD E2E passes |
| 7 | Recruitment & onboarding | Pipeline with transition rules and hiring approval; ten-step wizard with autosave and uploads | Onboarding save/resume E2E passes |
| 8 | Leave, benefits, documents | Transaction-safe balances, accrual, holidays, overlap rules; eligibility and enrollment; private versioned documents | Leave kernel tests + E2E pass |
| 9 | Approvals, notifications, reporting, admin | Multi-level engine, delegation, escalation, notification center, workforce reports, settings and audit UI | Approval kernel tests pass |
| 10 | Testing, accessibility, security | PHPUnit, Vitest, Playwright, axe, PHPCS, PHPStan, security headers, rate limiting | All suites green |
| 11 | DevSecOps & AWS | Production image, CI, scanning, deploy workflows, Terraform | Image builds and runs; `terraform validate` and Trivy pass |
| 12 | Documentation | Architecture, API, guides, interview prep, learning roadmap | Docs reviewed against the code |

## Key decisions

| Decision | Choice | Why |
| --- | --- | --- |
| GraphQL server | `webonyx/graphql-php` with a schema-first SDL inside a custom module | Full control over authorization, batching, limits and error format; the same SDL drives frontend codegen. The contributed `graphql` module was evaluated but adds a plugin layer this API does not need. Migrating later is possible because resolvers delegate to services. |
| Authentication | Drupal session cookie (HttpOnly, SameSite=Lax) + `X-CSRF-Token`, same origin through CloudFront path routing | No tokens in JavaScript storage, no refresh-token handling in the browser, no CORS surface. OAuth 2.0/OIDC with PKCE is documented as an option for split-origin or SSO deployments. |
| Data model | Custom content entities instead of nodes | Transactional HR data needs its own tables, access handlers and validation instead of node grants and editorial UI. |
| Workflow engine | Custom `ApprovalService` + `ApprovalDecidedEvent` | Multi-level routing to concrete managers, delegation and escalation are domain rules that do not map well to core Workflows/Content Moderation. |
| Server state vs client state | Apollo cache for server data, Zustand only for UI preferences | Avoids duplicated, stale copies of API data. |
| Private files in AWS | EFS mounted at `private://` | Works with Drupal's private stream wrapper without extra modules; S3 (s3fs) is a documented alternative. |
