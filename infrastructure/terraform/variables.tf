variable "project" {
  description = "Project name used in resource names."
  type        = string
  default     = "hrflow"
}

variable "environment" {
  description = "Deployment environment (staging or production)."
  type        = string
  validation {
    condition     = contains(["staging", "production"], var.environment)
    error_message = "environment must be staging or production."
  }
}

variable "aws_region" {
  description = "Primary AWS region."
  type        = string
  default     = "us-east-1"
}

variable "domain_name" {
  description = "Route 53 hosted zone, e.g. example.com."
  type        = string
}

variable "app_subdomain" {
  description = "Subdomain for the application (CloudFront)."
  type        = string
  default     = "hr"
}

variable "vpc_cidr" {
  description = "VPC CIDR block."
  type        = string
  default     = "10.40.0.0/16"
}

variable "image_tag" {
  description = "Initial Drupal image tag (a git SHA pushed to ECR); CI deploys newer revisions."
  type        = string
}

variable "drupal_cpu" {
  description = "Fargate task CPU units."
  type        = number
  default     = 512
}

variable "drupal_memory" {
  description = "Fargate task memory (MiB)."
  type        = number
  default     = 1024
}

variable "drupal_min_tasks" {
  description = "Minimum number of Drupal tasks."
  type        = number
  default     = 1
}

variable "drupal_max_tasks" {
  description = "Maximum number of Drupal tasks (autoscaling)."
  type        = number
  default     = 3
}

variable "db_instance_class" {
  description = "RDS instance class."
  type        = string
  default     = "db.t4g.micro"
}

variable "db_multi_az" {
  description = "Run RDS in Multi-AZ mode."
  type        = bool
  default     = false
}

variable "db_backup_retention_days" {
  description = "Automated backup retention."
  type        = number
  default     = 7
}

variable "redis_node_type" {
  description = "ElastiCache node type."
  type        = string
  default     = "cache.t4g.micro"
}

variable "single_nat_gateway" {
  description = "Use one NAT gateway (cheaper) instead of one per AZ."
  type        = bool
  default     = true
}

variable "alert_email" {
  description = "Email address subscribed to CloudWatch alarms."
  type        = string
}

variable "github_repository" {
  description = "owner/repo allowed to deploy through GitHub OIDC."
  type        = string
  default     = "anisur-rahman/hrflow-headless-drupal-graphql-react"
}

variable "waf_rate_limit" {
  description = "Requests per 5 minutes per IP before WAF blocks."
  type        = number
  default     = 2000
}
