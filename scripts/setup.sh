#!/usr/bin/env bash
# One-command local setup: DDEV, Composer, Drupal install, HRFlow modules,
# synthetic demo data and frontend dependencies.
# Usage: scripts/setup.sh [--reinstall]
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [ ! -f .env ]; then
  echo "Creating .env with random local passwords (git-ignored)."
  cat > .env <<ENV
# Local development secrets. Never commit this file.
HRFLOW_ADMIN_PASSWORD=$(openssl rand -base64 18 | tr -d '/+=' | cut -c1-20)
HRFLOW_DEMO_PASSWORD=HRFlow-Demo-$(openssl rand -hex 4)
ENV
fi
set -a; . ./.env; set +a

cd backend
ddev start
ddev composer install --no-interaction

# Read-only settings.php stops the installer from appending credentials or a
# hash salt to the versioned file (they come from settings.ddev.php).
chmod 444 web/sites/default/settings.php

if [ "${1:-}" = "--reinstall" ] || ! ddev drush status --field=bootstrap 2>/dev/null | grep -q Successful; then
  ddev drush site:install minimal --site-name="HRFlow" --account-name=admin \
    --account-pass="$HRFLOW_ADMIN_PASSWORD" -y
  ddev drush pm:install hrflow_demo hrflow_admin dblog -y
fi
ddev drush hrflow:seed --password="$HRFLOW_DEMO_PASSWORD"
ddev drush cache:rebuild

cd "$ROOT/frontend"
npm install

cat <<MSG

HRFlow is ready.
  Backend:  https://hrflow-headless.ddev.site  (admin / see .env)
  Frontend: cd frontend && npm run dev  ->  http://localhost:5174
  Demo users (password HRFLOW_DEMO_PASSWORD in .env):
    employee.demo manager.demo hr.demo recruiter.demo hradmin.demo sysadmin.demo auditor.demo
MSG
