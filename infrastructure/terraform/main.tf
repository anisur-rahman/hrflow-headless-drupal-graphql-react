locals {
  name       = "${var.project}-${var.environment}"
  app_domain = "${var.app_subdomain}.${var.domain_name}"
  # ALB origin hostname used only by CloudFront.
  origin_domain = "origin-${var.app_subdomain}.${var.domain_name}"
  production    = var.environment == "production"
  tags = {
    Project     = var.project
    Environment = var.environment
    ManagedBy   = "terraform"
  }
  # Paths served by Drupal; everything else is the React SPA from S3.
  api_paths = ["/graphql", "/api/*", "/user/login*", "/user/logout*", "/session/token"]
}

data "aws_availability_zones" "available" {
  state = "available"
}

data "aws_caller_identity" "current" {}

data "aws_route53_zone" "main" {
  name = var.domain_name
}

# Shared secret header proving a request came through CloudFront.
resource "random_password" "origin_verify" {
  length  = 40
  special = false
}
