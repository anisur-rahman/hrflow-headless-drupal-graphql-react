# Testing

| Layer | Tool | Location | Count |
| --- | --- | --- | --- |
| PHP unit | PHPUnit 11 | `backend/web/modules/custom/*/tests/src/Unit` | 10 |
| Drupal kernel (real services + DB) | PHPUnit | `*/tests/src/Kernel` | 15 |
| Drupal functional (HTTP) | PHPUnit `BrowserTestBase` | `*/tests/src/Functional` | 1 |
| Frontend unit & component | Vitest, React Testing Library, Apollo `MockedProvider` | `frontend/src/**/*.test.ts(x)` | 37 |
| End to end + accessibility | Playwright, axe-core | `frontend/e2e` | 16 |
| API smoke | bash + curl | `scripts/api-smoke.sh` | 15 queries × role |

## Running

```bash
# Backend (inside DDEV; SIMPLETEST_DB is set in phpunit.xml.dist)
cd backend
ddev exec vendor/bin/phpunit -c phpunit.xml.dist
ddev exec vendor/bin/phpunit -c phpunit.xml.dist --testsuite kernel
ddev exec vendor/bin/phpunit -c phpunit.xml.dist --filter LeaveWorkflowTest

# Frontend
cd frontend
npm test
npm run test:coverage
npm run e2e                      # needs DDEV + seeded data; starts Vite automatically
npx playwright test --ui         # interactive
SCREENSHOTS=1 npx playwright test zz-screenshots   # regenerate docs/screenshots
```

## What is covered

**Backend**

* Record-level access: managers see direct and indirect reports, not other teams; employees see self and manager chain; HR sees all.
* Field-level access: salary/DOB hidden from managers, visible to self and HR.
* Circular manager relationships rejected.
* Employee lifecycle through the service: permission checks, validation errors, employee numbers, history entries, deactivation, audit trail without salary values, immutable audit entries.
* Leave: balance pending → used on approval, overlap rejection, self-approval and unrelated-approver rejection, double-decision conflict, notification to requester, cancellation restoring balance, rejection requiring comment, insufficient balance, invalid dates, two-level (manager → HR) approval for long leave, escalation to the next manager.
* GraphQL: anonymous access, missing API permission, scoped lists with nulled sensitive fields, `NOT_FOUND` for out-of-scope ids, mutation authorization, structured validation errors, leave mutation end to end, depth limit, syntax errors.
* HTTP: anonymous `viewer`, security headers, malformed bodies, CSRF enforcement with session cookies.
* Unit: working-day calculation with weekends/holidays; onboarding step validation (age, contact, conditional dependents, signature).

**Frontend**

* Zod schemas (leave, onboarding steps, employee, job, benefits coverage rules), date/currency formatting, CSV escaping and formula injection, org-tree building and search paths, safe redirects, stage transitions, calendar grid.
* Components: `StatusChip`, `ConfirmDialog` required comment, `LoginPage` validation, `ProtectedRoute`/`Can` permission behavior.
* Apollo integration: `EmployeesPage` renders API data and permission-dependent actions; `LeaveRequestPage` computes working days, warns on insufficient balance and sends the exact mutation variables.

**End to end** (real Drupal + React)

* Invalid login, redirect after login, logout.
* Employee cannot open HR pages; API rejects a forged `createEmployee`; manager sees only their line without salaries.
* Private documents: allowed PDF download works, HR-only document returns 404.
* HR creates, searches and edits an employee; client-side validation messages.
* Employee submits leave → manager approves with comment → employee sees approval → cancellation restores balance; rejection requires a comment.
* Onboarding validation, save and exit, resume with persisted data.
* axe WCAG 2.0/2.1/2.2 A/AA scans of login and nine main pages, and dark mode; mobile drawer without horizontal scroll.

## CI

`.github/workflows/ci.yml` runs frontend checks, backend checks (PHPCS, PHPStan, composer audit, PHPUnit against MariaDB with PHP's built-in server for functional tests), Trivy filesystem and image scans, and the Playwright suite in DDEV on `main`.
