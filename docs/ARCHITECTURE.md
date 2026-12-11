# Architecture and deployment design
Browser React → Apollo → Drupal GraphQL controller → Drupal node storage → MariaDB. DDEV provides the local runtime. Generic records are a starting point; replace free-text fields with typed entities and validated relationships before real HR use.

## Production target (not provisioned)
CloudFront with private S3 origin for React and ALB origin for Drupal API/auth routes; ECS Fargate Drupal containers, ECR images, RDS MariaDB, private S3 documents, Secrets Manager, CloudWatch and optional Redis. Disable shared caching for authenticated API responses. Configure HTTPS, cookie policy, same-origin routing, WAF and least-privilege IAM. Add persistent file storage, cron, database backups, deployment rollback and Terraform after local integration is verified. Do not deploy this starter with real PII.

## Domain design
Employees reference departments, positions and managers. Leave requests reference employee and leave balance; approval must be atomic and idempotent. Recruitment links applicants and jobs. Onboarding stores step progress and draft data. Documents require per-record access and malware scanning. Audit events should be append-only. These domain-specific rules are future implementation work.
