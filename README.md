# HRFlow Headless Enterprise
Drupal 11 + GraphQL + React 19 / TypeScript / Apollo Client.

## Status
Development starter, not production-ready. Thirteen generic record screens share a Drupal entity-backed GraphQL API. Specialized HR workflows, OAuth/OIDC, field-level security, uploads, analytics and AWS infrastructure are planned, not implemented. Use synthetic data only. The API uses webonyx/graphql-php directly in a Drupal controller, not the contributed Drupal GraphQL module. Local authentication uses Drupal session cookies and CSRF tokens.

## Start locally (macOS)
Install Docker Desktop, DDEV and Node 22. Start Docker Desktop. From the extracted project:
```bash
cd backend
ddev start
ddev composer install
ddev drush site:install standard --account-name=admin -y
ddev drush en hrflow -y
ddev drush uli
```
Set a local admin password using the one-time login link or `ddev drush user:password admin YOUR_LOCAL_PASSWORD`. Never commit passwords. Then from the project root:
```bash
bash scripts/seed.sh
cd frontend
npm install
npm run dev
```
Open the Vite URL (normally http://localhost:5173) and sign in with the Drupal admin account. The development proxy forwards API requests to DDEV. If cookie authentication fails, inspect browser cookies and Drupal session settings; use HTTPS locally if required. Do not disable CSRF checks. Run `npm run build` and `npm test`.

## API example
After login, the frontend sends a CSRF token with POST /graphql. Query: `query { records(kind:"employee") { id title status details } }`. Mutation: `mutation { saveRecord(kind:"employee",title:"Demo",status:"Draft",details:"Synthetic") { id title } }`.

## Access model
Administrators can manage records; other accounts need access hrflow api permission and Drupal node view permission and are restricted to owned records. Mutation requires manage hrflow records and native node create/update access. This is a baseline, not a complete HR authorization model. Do not grant broad node permissions or expose sensitive records through Drupal's ordinary node routes.

## Documentation
See docs/ROADMAP.md, docs/ARCHITECTURE.md and docs/TESTING.md.
