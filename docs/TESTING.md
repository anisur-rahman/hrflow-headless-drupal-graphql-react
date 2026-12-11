# Verification checklist
- Install Composer and npm dependencies and verify Drupal module installation.
- Sign in, query employees, create a synthetic record, edit it and reload.
- Verify anonymous API requests fail; verify non-manager mutations fail and non-manager queries cannot return other owners' records.
- Verify invalid status, invalid bundle and missing CSRF token fail.
- Test keyboard navigation, labels, mobile layout and error messages.
- Add automated Drupal kernel and functional tests and Playwright browser tests before production.

The included Vitest test is only a placeholder smoke test, not evidence of functional coverage. CI is provided but has not been executed here.
