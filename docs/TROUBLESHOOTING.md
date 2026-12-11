# Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `ddev start` fails with `failed to xattr … ._Dockerfile: operation not permitted` | Project on an exFAT external drive (macOS AppleDouble `._*` files) | Move the project to an APFS volume (e.g. `~/Projects`) |
| `Port 5174 is already in use` | Another Vite app | Stop it, or `npx vite --port 5180` (and use that URL) |
| `Bind for 0.0.0.0:8088 failed` (docker compose) | Port in use | `HRFLOW_HTTP_PORT=8090 docker compose … up` |
| A DDEV project named `hrflow` already exists | Name clash with another checkout | This repo uses `hrflow-headless`; `ddev list` / `ddev delete -O <name>` for old projects |
| Blank page / `Failed opening required vendor/autoload_runtime.php` | Composer plugin `symfony/runtime` disabled | `ddev composer config allow-plugins.symfony/runtime true && ddev composer install` |
| GraphQL returns an HTML 403 page | Missing or stale `X-CSRF-Token` with a session cookie | The frontend refreshes the token automatically; with curl fetch `/session/token` after logging in |
| `UNAUTHENTICATED` after login in the browser | Cookie not sent: app opened on a different origin than the proxy | Use http://localhost:5174 (the Vite proxy), not the DDEV URL with the dev server |
| Login says "Too many failed attempts" | Drupal flood control | Wait, or `ddev drush sqlq "DELETE FROM flood"` |
| `Insufficient balance` / `overlap` when testing leave | Seed data already contains requests | Pick other dates, or cancel the existing request |
| Installer writes database credentials into `settings.php` | `settings.php` writable during `site:install` | `chmod 444 backend/web/sites/default/settings.php` before installing (setup.sh does this) and `git checkout` the file |
| E2E tests fail on first run | Missing browsers or backend not seeded | `npx playwright install chromium`; run `scripts/setup.sh`; ensure `.env` has `HRFLOW_DEMO_PASSWORD` |
| `npm run codegen` changes many files in CI | Schema or operations changed without regenerating | Run `npm run codegen` and commit `src/graphql/generated` |
| PHPUnit kernel tests cannot connect to DB | Running outside DDEV | Use `ddev exec vendor/bin/phpunit …` or set `SIMPLETEST_DB` |
| `Max query depth should be 10` | Query nests too deeply | Flatten the query or adjust `hrflow_core.settings:max_query_depth` |
| Emails not arriving | Queue runs on cron | `ddev drush cron`, then `ddev mailpit` |
