# Interview questions (answered from this project)

## Architecture

**Why fully decoupled instead of a Drupal theme?**
Independent deployments and scaling, a modern React UX, and a clean API contract that other clients (mobile, integrations) can reuse. Drupal stays the system of record for data, rules and permissions.

**How do the SPA and API authenticate without OAuth?**
They share one origin (Vite proxy locally, CloudFront path routing in production). Drupal's HttpOnly session cookie authenticates; state-changing requests carry `X-CSRF-Token`. No tokens in `localStorage`, no CORS. OAuth/OIDC with PKCE is the choice for split origins or SSO.

**Why custom content entities instead of nodes?**
HR records are transactional and sensitive: dedicated tables, typed base fields, custom access handlers and validation, no revision/editorial overhead (except documents, which use revisions for versioning).

## Drupal

**How is record-level security enforced consistently?**
`HrAccess` computes visible employee ids (self, reports, manager chain). Entity access handlers and list resolvers both use it, so `employee(id)` and `employees` never disagree. Out-of-scope ids return `NOT_FOUND`.

**How do you prevent double-spending a leave balance?**
Inside a DB transaction the balance row is locked with `SELECT … FOR UPDATE`, reloaded, checked and updated. Approval decisions lock the approval row too; event subscribers run in the same transaction.

**How do domain modules react to approvals without coupling?**
`ApprovalService` dispatches `ApprovalDecidedEvent`; leave, recruitment and onboarding subscribe and filter by type.

**Where do business rules live?**
In services (`LeaveService`, `ApprovalService`, `OnboardingValidator`…), tested with kernel tests. Resolvers only map GraphQL to service calls.

**What modern Drupal 11 APIs are used?**
PHP attributes for entities, constraints and queue workers; OOP hooks (`#[Hook]`); autowired services; `AutowireTrait` in controllers and Drush commands.

## GraphQL

**How do you avoid N+1 queries?**
References resolve through `EntityBuffer`, which queues ids and returns `GraphQL\Deferred`; graphql-php resolves a level at once so one `loadMultiple()` serves all rows. Aggregates (headcount, application counts) use one grouped query per request.

**How do you protect the API from abusive queries?**
Depth limit, complexity limit with list cost proportional to `limit`, max page size, body size limit, per-user rate limiting, introspection off in production, WAF in front.

**How are errors returned?**
Business exceptions become `extensions.code` (`FORBIDDEN`, `VALIDATION` with `fieldErrors`, `CONFLICT`…); unexpected errors return a generic message and are logged.

**Why schema-first?**
The SDL is the contract reviewed in PRs and the input for TypeScript codegen; CI fails if generated types drift.

## React

**Where does state live?**
Server data in the Apollo cache, form state in React Hook Form, UI preferences in Zustand. Avoid copying API data into global stores.

**How does the onboarding wizard autosave?**
Each step registers its RHF form; a `watch` subscription debounces `saveOnboardingDraft(validate:false)`. "Next" runs Zod validation, then `validate:true` on the server, mapping field errors back into the form.

**Is hiding a button security?**
No. `Can` and `ProtectedRoute` are UX; E2E tests call the API directly to prove Drupal rejects forbidden operations.

## Testing, accessibility, DevOps

**What does a kernel test give you over a unit test?**
Real container, entity storage and database: access handlers, constraints, transactions and event subscribers are exercised together.

**How do you test accessibility?**
axe-core in Playwright against main pages in light and dark mode; it caught real issues (focusable SVG in `aria-hidden`, list markup, label/name mismatch, contrast).

**How is the ALB protected if it's public?**
Security group allows only CloudFront's origin-facing prefix list, and the listener forwards only requests with a secret `X-Origin-Verify` header added by CloudFront.

**How do deployments authenticate to AWS?**
GitHub OIDC → IAM role whose trust policy is restricted to this repository's GitHub environment; no long-lived keys.

**How do you roll back?**
ECS deployment circuit breaker rolls back failed deployments automatically; otherwise redeploy the previous SHA. Frontend assets are content-hashed, so rollback is re-uploading the previous build.
