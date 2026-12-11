# Deployment

Nothing in this repository deploys automatically. Deployments are manual GitHub Actions runs (`workflow_dispatch`) gated by GitHub environments, after Terraform has been applied by a person with AWS access.

## Pipeline

```mermaid
flowchart LR
  dev[Push / PR] --> ci[CI: lint · types · unit · kernel · functional · E2E · Trivy · audits]
  ci -->|manual| be[deploy-backend.yml]
  ci -->|manual| fe[deploy-frontend.yml]
  be --> ecr[(ECR image :git-sha)] --> ecs[ECS rolling deploy<br/>circuit breaker rollback] --> drush[drush deploy task] --> smoke1[/api/health/]
  fe --> s3[(S3 assets immutable,<br/>index.html no-cache)] --> inv[CloudFront invalidation] --> smoke2[GET /]
```

## First-time setup

1. **State backend:** create an S3 bucket + DynamoDB lock table; copy `infrastructure/terraform/environments/<env>.backend.hcl.example` to `<env>.backend.hcl`.
2. **GitHub OIDC provider** in the AWS account (`token.actions.githubusercontent.com`), once per account.
3. **Bootstrap image:** Terraform references an image tag that must exist. Build and push one manually:
   ```bash
   aws ecr get-login-password | docker login --username AWS --password-stdin <account>.dkr.ecr.<region>.amazonaws.com
   docker build -f infrastructure/docker/drupal/Dockerfile --build-context config=infrastructure/docker/drupal \
     -t <repo-url>:$(git rev-parse HEAD) backend && docker push <repo-url>:$(git rev-parse HEAD)
   ```
   (Run `terraform apply -target=aws_ecr_repository.drupal` first to create the repository.)
4. **Apply Terraform:**
   ```bash
   cd infrastructure/terraform
   cp environments/staging.tfvars.example environments/staging.tfvars   # edit
   terraform init -backend-config=environments/staging.backend.hcl
   terraform plan -var-file=environments/staging.tfvars -out plan.out
   terraform apply plan.out
   ```
5. **Install Drupal once** (ECS Exec is enabled outside production):
   ```bash
   aws ecs execute-command --cluster hrflow-staging --task <task-id> --container drupal --interactive \
     --command "drush site:install minimal -y && drush pm:install hrflow_security -y"
   ```
6. **GitHub environment variables** (`staging`, `production`; add required reviewers to `production`):

   | Variable | Source |
   | --- | --- |
   | `AWS_REGION` | tfvars |
   | `AWS_DEPLOY_ROLE_ARN` | output `github_deploy_role_arn` |
   | `ECR_REPOSITORY` | `hrflow-<env>-drupal` |
   | `ECS_CLUSTER`, `ECS_SERVICE` | outputs `ecs_cluster`, `ecs_service` |
   | `ECS_NETWORK_CONFIGURATION` | output `ecs_network_configuration` |
   | `FRONTEND_BUCKET`, `CLOUDFRONT_DISTRIBUTION_ID` | outputs |
   | `API_BASE_URL`, `APP_BASE_URL` | output `app_url` |

## Routine deployments

* **Backend:** Actions → *Deploy backend* → choose environment. Builds the image tagged with the commit SHA, registers a task definition, waits for the ECS service to stabilize (failed health checks roll back automatically), runs `drush deploy` (database updates, config import, cache rebuild) and checks `/api/health`.
* **Frontend:** Actions → *Deploy frontend*. Builds with Vite, uploads hashed assets with a one-year immutable cache and `index.html` with `no-cache`, invalidates CloudFront.

## Rollback

* **Backend:** re-run *Deploy backend* on the previous commit, or `aws ecs update-service --task-definition <previous-revision>`. The circuit breaker rolls back automatically when new tasks fail health checks. Database changes should be backward compatible (expand/contract) so the previous image keeps working.
* **Frontend:** re-run *Deploy frontend* on the previous commit (assets are content-hashed, so old and new builds can coexist).
* **Database:** restore an RDS snapshot or point-in-time recovery (retention 7 days staging / 30 days production).

## Environment configuration

| Setting | Development | Staging | Production |
| --- | --- | --- | --- |
| `HRFLOW_ENV` | development | staging | production |
| GraphQL introspection | on | on | off |
| HSTS header | off | on | on |
| Demo data | yes | optional (synthetic only) | never |
| RDS | DDEV | single AZ, 7-day backups | Multi-AZ, 30-day backups, deletion protection |
| Tasks | 1 | 1–2 | 2–6 autoscaling |
