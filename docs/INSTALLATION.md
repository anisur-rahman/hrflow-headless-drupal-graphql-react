# Installation

## Prerequisites

| Tool | Version | Check |
| --- | --- | --- |
| Docker Desktop / OrbStack / Colima | current | `docker --version` |
| DDEV | ≥ 1.24 | `ddev --version` |
| Node.js | ≥ 20.19 (22 LTS recommended) | `node --version` |
| Git | any | `git --version` |

On macOS: `brew install ddev/ddev/ddev node`. Start Docker before continuing.

> **External drives:** keep the project on an APFS/ext4 volume. exFAT drives create `._*` metadata files that break Docker image builds and Drupal plugin discovery.

## One-command setup

```bash
git clone https://github.com/anisur-rahman/hrflow-headless-drupal-graphql-react.git
cd hrflow-headless-drupal-graphql-react
scripts/setup.sh
```

The script:

1. Creates `.env` with random local passwords (`HRFLOW_ADMIN_PASSWORD`, `HRFLOW_DEMO_PASSWORD`).
2. Starts DDEV (`hrflow-headless` project) and runs `composer install`.
3. Installs Drupal (minimal profile) with `settings.php` read-only, so the installer cannot write credentials into the versioned file.
4. Enables `hrflow_demo` (which pulls in every HRFlow module) and Admin Toolbar.
5. Runs `drush hrflow:seed` (500 employees, 15 departments, 50 positions, 10 locations, 100 jobs, 300 candidates, 200 leave requests, 100 onboarding applications, 100 enrollments, 220 approvals, 300 notifications, documents, history and audit records, seven demo users).
6. Runs `npm install` in `frontend/`.

Then:

```bash
cd frontend
npm run dev          # http://localhost:5174
```

Use `scripts/setup.sh --reinstall` to wipe and reinstall Drupal.

## Manual setup

```bash
cd backend
ddev start
ddev composer install
chmod 444 web/sites/default/settings.php
ddev drush site:install minimal --site-name=HRFlow --account-name=admin --account-pass='choose-a-local-password' -y
ddev drush pm:install hrflow_demo admin_toolbar -y
ddev drush hrflow:seed --password='choose-a-demo-password'

cd ../frontend
npm install
npm run dev
```

## URLs

| What | URL |
| --- | --- |
| React app | http://localhost:5174 |
| Drupal admin | https://hrflow-headless.ddev.site/admin |
| GraphQL endpoint | POST https://hrflow-headless.ddev.site/graphql |
| Health check | https://hrflow-headless.ddev.site/api/health |
| Mailpit (queued notification emails) | `ddev mailpit` |

The Vite dev server proxies `/graphql`, `/api`, `/user/login`, `/user/logout` and `/session/token` to DDEV (`HRFLOW_BACKEND_URL` overrides the target), so the browser talks to one origin.

## Useful commands

```bash
ddev drush hrflow:seed --password=...     # idempotent: safe to re-run
ddev drush cron                            # escalations + notification emails
ddev drush cset hrflow_core.settings annual_leave_days 25 -y
cd frontend && npm run codegen             # after editing schema.graphqls or operations
scripts/api-smoke.sh hr.demo               # quick API check for a role
```

## Production-like container locally

```bash
docker compose -f infrastructure/docker/docker-compose.yml up --build
docker compose -f infrastructure/docker/docker-compose.yml exec drupal drush si minimal -y
docker compose -f infrastructure/docker/docker-compose.yml exec drupal drush en hrflow_security -y
curl http://localhost:8088/api/health
```
