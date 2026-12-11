# Implementation status

Last verified: December 2026 on macOS (Apple Silicon), DDEV 1.25, Drupal 11.5.0, PHP 8.3, Node 25.

## Verification summary

| Check | Result |
| --- | --- |
| PHPUnit (unit, kernel, functional) | ✅ 26 tests, 526 assertions |
| PHPCS (Drupal, DrupalPractice) | ✅ clean |
| PHPStan level 5 | ✅ clean (baseline limited to entity type-narrowing) |
| Vitest + React Testing Library | ✅ 37 tests |
| ESLint, Prettier, `tsc -b` | ✅ clean |
| Vite production build | ✅ no chunk warnings |
| Playwright E2E (16 tests incl. axe WCAG 2.2 AA, dark mode, mobile) | ✅ 3 consecutive green runs |
| API smoke test (`scripts/api-smoke.sh`) for 6 roles | ✅ |
| Seeder idempotency (run twice) | ✅ no duplicates |
| Production Docker image (build + compose install + health check) | ✅ |
| `terraform validate`, Trivy filesystem/config scan | ✅ |
| GitHub Actions CI (frontend, backend, security, image, E2E in DDEV) | ✅ all jobs green on `main` (required checks for pull requests) |
| AWS deployment | ⏸️ Not deployed (Terraform and workflows are ready; deploying requires an AWS account and explicit approval) |

## Phases

| Phase | Status |
| --- | --- |
| 1 Review & environment | ✅ Done |
| 2 Drupal foundation & data model | ✅ Done |
| 3 GraphQL API | ✅ Done |
| 4 React foundation | ✅ Done |
| 5 Authentication & RBAC | ✅ Done (session + CSRF; OIDC optional, see below) |
| 6 Employees & organization | ✅ Done |
| 7 Recruitment & onboarding | ✅ Done |
| 8 Leave, benefits, documents | ✅ Done |
| 9 Approvals, notifications, reporting, admin | ✅ Done |
| 10 Testing, accessibility, security | ✅ Done |
| 11 DevSecOps & AWS | ✅ Code complete, ⏸️ not applied to AWS |
| 12 Documentation | ✅ Done |

## Deviations from the original specification

These are deliberate and documented in [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md):

* **GraphQL** uses `webonyx/graphql-php` directly (schema-first) instead of the contributed `graphql` module.
* **Authentication** uses Drupal sessions + CSRF on a single origin instead of OAuth 2.0/OIDC. Roles, record-level and field-level authorization are fully implemented.
* **Candidate** data is stored on the job application (one candidate per application).
* **PDF reports** use a print stylesheet (browser "Save as PDF"); there is no server-side PDF renderer.
* **Contributed modules** Webform, ECA, Search API, Facets, Paragraphs and Pathauto are not used: the React app owns all forms and search runs through entity queries. Admin Toolbar and core Views (for entity data in the admin UI) are installed.
* **Private files in AWS** are on EFS rather than S3; S3 holds document backups.

## Known limitations / next steps

* OAuth 2.0 / OIDC (e.g. Simple OAuth or an external IdP with PKCE) for SSO or split-origin deployments.
* S3-backed private files via `s3fs` as an alternative to EFS.
* Redis is wired in `settings.php` for production (`REDIS_HOST`) but the `drupal/redis` module is not installed locally.
* Notification preferences cover email on/off only (no per-event preferences).
* Onboarding approval updates the employee's phone number; other wizard data stays on the application record.
* No UI yet for creating positions/locations or linking user accounts to employees (API/Drush only); Drupal admin shows entity data through Views but has no entity edit forms.
* No internationalization (English only).
* Optional AI phase (policy chatbot, RAG search, resume summarization) has not been started.
