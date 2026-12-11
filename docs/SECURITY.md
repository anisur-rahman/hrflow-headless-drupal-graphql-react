# Security

HRFlow handles sensitive personnel data, so security is enforced on the server at every layer. The React UI hides actions for usability, but it is never trusted.

## Threat model highlights

| Threat | Mitigation |
| --- | --- |
| Unauthenticated access | Every GraphQL root field except `viewer` requires an authenticated user with *access hrflow api* (`UNAUTHENTICATED` / `FORBIDDEN`) |
| Horizontal privilege escalation (seeing colleagues' data) | `HrAccess` scopes list queries and entity access to own record, reporting line and manager chain; out-of-scope ids return `NOT_FOUND` |
| Sensitive field exposure | Salary, DOB, gender and phone are field-access protected; resolvers return `null` |
| Workflow abuse (self-approval, double approval, approving others' teams) | `ApprovalService::canDecide()` (assigned approver or HR queue, no self-approval), row lock + status check, `CONFLICT` on repeat |
| CSRF | Session cookies are `SameSite=Lax`; all state-changing endpoints require `X-CSRF-Token` (Drupal `_csrf_request_header_token`), verified by a functional test |
| XSS | React escapes output; API responses carry `Content-Security-Policy: default-src 'none'`; the SPA CSP is set in CloudFront |
| Injection | Entity queries and parameterized DB API only; no string-built SQL with user input |
| Malicious uploads | Extension allow-list, 10 MB limit, MIME sniffing (`finfo`), sanitized names, private stream wrapper, random-suffixed paths, download only after access check, `nosniff` + attachment disposition |
| Enumeration | Inaccessible records and files return 404 |
| Brute force / abuse | Drupal login flood control, API rate limiting (flood), WAF rate rule and managed rule sets |
| Expensive queries | Depth and complexity limits, max page size 100, body size limit |
| Information leakage | Generic error messages for unexpected exceptions (logged server-side), introspection disabled in production, `ServerTokens Prod`, no `X-Powered-By` |
| Audit tampering | Append-only audit entity; compensation values never written to logs |
| Secrets in Git | `.env`, `settings.local.php`, `settings.ddev.php` ignored; `settings.php` reads env vars; production secrets in AWS Secrets Manager (KMS); Trivy secret scanning in CI |
| Supply chain | `composer audit`, `npm audit`, Dependabot, Trivy image scan |

## Roles and permissions

| Capability | Employee | Manager | HR Specialist | Recruiter | HR Admin | System Admin | Auditor |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Own profile, leave, benefits, onboarding | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| View reporting line | — | ✓ | all | all | all | all | all |
| Approve team leave | — | ✓ (assigned) | HR level | — | HR level | — | — |
| Sensitive fields of others | — | — | ✓ | — | ✓ | — | — |
| Create / edit employees | — | — | ✓ | — | ✓ | — | — |
| Recruitment | open jobs | open jobs | open jobs | ✓ | ✓ | — | — |
| Manage documents | — | managers level | ✓ | — | ✓ | — | — |
| Reports | — | team | org | — | org | org | org |
| Users, roles, settings | — | — | — | — | ✓ | ✓ | — |
| Audit log | — | — | — | — | ✓ | ✓ | ✓ |

Permissions are defined per module (`*.permissions.yml`) and assigned in `hrflow_security/config/install/user.role.*.yml`.

## Authentication

* Login: `POST /user/login?_format=json` (Drupal core). Logout: `POST /user/logout?_format=json&token=…`.
* Session cookie: HttpOnly, Secure in production, SameSite=Lax, strict session mode.
* Single origin (Vite proxy / CloudFront) means first-party cookies and no CORS. CORS stays disabled in `services.yml`; enable it with an explicit origin list only for split-origin deployments.
* SSO / OIDC with PKCE is a documented extension point (see IMPLEMENTATION_STATUS.md).

## Data protection

* Synthetic data only in non-production environments.
* Encryption at rest (RDS, EFS, S3, Secrets Manager with a customer-managed KMS key) and in transit (TLS 1.2+ at CloudFront and ALB, TLS to Redis, `require_secure_transport` on RDS).
* Private files never get public URLs.

## Reporting a vulnerability

Please open a private security advisory on GitHub instead of a public issue.
