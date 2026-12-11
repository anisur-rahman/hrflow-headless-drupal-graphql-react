# AWS architecture

Terraform in [`infrastructure/terraform`](../infrastructure/terraform) describes the production design. It has been validated (`terraform validate`, Trivy config scan) but **not applied**: creating it incurs AWS charges and requires explicit approval.

```mermaid
flowchart TB
  user([Users]) --> r53[Route 53<br/>hr.example.com]
  r53 --> cf[CloudFront<br/>TLS 1.2+, HTTP/3, security headers]
  waf[AWS WAF<br/>managed rules + rate limit] --- cf
  cf -->|"/* (SPA)"| s3[(S3 frontend<br/>private, OAC)]
  cf -->|"/graphql, /api/*, /user/login*, /session/token"<br/>+ X-Origin-Verify| alb[ALB<br/>CloudFront prefix list only]
  subgraph vpc[VPC 10.40.0.0/16 · 2 AZs]
    subgraph public[Public subnets]
      alb
      nat[NAT gateway]
    end
    subgraph private[Private subnets]
      ecs[ECS Fargate<br/>Drupal tasks · ARM64<br/>autoscaling 1–6]
      redis[(ElastiCache Redis<br/>TLS)]
      efs[(EFS<br/>private files)]
    end
    subgraph db[Database subnets]
      rds[(RDS MariaDB 10.11<br/>Multi-AZ in prod)]
    end
  end
  alb --> ecs
  ecs --> rds & redis & efs
  ecs --> nat --> internet((AWS APIs / SMTP))
  ecr[(ECR)] -.image.-> ecs
  sm[Secrets Manager + KMS] -.secrets.-> ecs
  ecs -.logs/metrics.-> cw[CloudWatch<br/>alarms → SNS]
  gha[GitHub Actions<br/>OIDC role] -.deploy.-> ecr & ecs & s3
```

## Components

| Service | Configuration |
| --- | --- |
| VPC | 2 AZs; public, private and isolated database subnets; one NAT (staging) or one per AZ (production); VPC flow logs |
| CloudFront | Default behavior → S3 SPA with a CloudFront Function rewriting extension-less paths to `/index.html`; API paths → ALB with caching disabled and all viewer headers/cookies forwarded; response headers policy (HSTS, CSP, frame options, nosniff) |
| WAF | Rate-based rule (2,000 req/5 min/IP), AWS Common, Known Bad Inputs, SQLi, IP reputation and PHP rule sets (body size rule in count mode for uploads) |
| ALB | HTTPS only (TLS 1.3 policy), security group allows only the CloudFront origin-facing prefix list; listener forwards only requests carrying the secret `X-Origin-Verify` header; access logs to S3; health check `/api/health` |
| ECS Fargate | ARM64 tasks (0.5 vCPU / 1 GB default), private subnets, no public IPs, CPU target tracking 60%, deployment circuit breaker with rollback, ECS Exec outside production |
| ECR | Immutable tags (git SHA), scan on push, lifecycle keeps 30 images |
| RDS MariaDB | gp3 with autoscaling storage, KMS encryption, RDS-managed master password in Secrets Manager, `require_secure_transport`, Performance Insights, error/slow logs, automated backups, deletion protection in production |
| ElastiCache Redis 7 | At-rest and in-transit encryption, 2 nodes with failover in production |
| EFS | Encrypted, elastic throughput, IA after 30 days, AWS Backup enabled, access point as `www-data` |
| S3 | Frontend (OAC), document backups (versioning, KMS, Glacier IR for old versions), logs (90-day expiry); all buckets block public access |
| Secrets Manager / KMS | Drupal hash salt and DB password, injected into tasks as secrets; customer-managed key with rotation |
| IAM | Task execution role (pull, logs, read two secrets); task role (S3 backups, EFS access point); GitHub deploy role limited to one repository *environment* via OIDC `sub` claim |
| CloudWatch | Log groups (30/90 days), alarms (5xx, unhealthy targets, ECS CPU, RDS CPU, RDS storage) to an encrypted SNS topic, dashboard |
| Route 53 / ACM | DNS-validated certificates (us-east-1 for CloudFront, regional for ALB), alias records |

## Estimated monthly cost (us-east-1, rough)

| Item | Staging | Production |
| --- | --- | --- |
| NAT gateway(s) | ~$35 | ~$70 |
| ALB | ~$20 | ~$25 |
| Fargate (ARM64) | ~$15 (1 task) | ~$30–90 (2–6 tasks) |
| RDS MariaDB | ~$15 (t4g.micro) | ~$110 (t4g.medium Multi-AZ) |
| ElastiCache | ~$12 (1× t4g.micro) | ~$50 (2× t4g.small) |
| WAF (ACL + 6 rules + requests) | ~$12 | ~$15 |
| CloudFront, S3, EFS, ECR | ~$5 | ~$15 |
| CloudWatch, Secrets Manager, KMS, Route 53 | ~$8 | ~$15 |
| **Total** | **≈ $120 / month** | **≈ $330–400 / month** |

Estimates exclude data transfer spikes and taxes; confirm with the AWS Pricing Calculator. Cheapest way to explore: keep staging stopped (scale ECS to 0, stop RDS) or run the production-like stack locally with `docker compose`.

## Backups and disaster recovery

| Data | Mechanism | RPO | RTO |
| --- | --- | --- | --- |
| Database | RDS automated backups + PITR (7/30 days), final snapshot on delete (prod) | ≤ 5 min | ~30 min (restore + repoint) |
| Private files | AWS Backup for EFS (daily) | 24 h | ~1 h |
| Document backups | S3 versioning + lifecycle | object-level | minutes |
| Application | Immutable images in ECR, infrastructure as code | — | redeploy in minutes |

Region failure: restore the latest snapshot and EFS backup into another region with the same Terraform (variables for region/domain), then update DNS.

## Scaling

* Horizontal: ECS service autoscaling on CPU (1–6 tasks); stateless tasks because sessions and cache live in the database/Redis and files on EFS.
* Database: vertical scaling of the instance class; read replicas if reporting load grows.
* Edge: CloudFront caches the SPA; API responses are never cached.

## Security configuration summary

Least-privilege IAM, no public subnets for compute or data, TLS everywhere, KMS encryption at rest, secrets only in Secrets Manager, WAF + rate limiting, origin cloaking for the ALB, immutable images, CI image scanning, and deploy credentials via short-lived OIDC tokens scoped to a GitHub environment.
