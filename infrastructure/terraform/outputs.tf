output "app_url" {
  description = "Public application URL."
  value       = "https://${local.app_domain}"
}

output "ecr_repository_url" {
  description = "Push Drupal images here."
  value       = aws_ecr_repository.drupal.repository_url
}

output "ecs_cluster" {
  value = aws_ecs_cluster.main.name
}

output "ecs_service" {
  value = aws_ecs_service.drupal.name
}

output "frontend_bucket" {
  value = aws_s3_bucket.frontend.id
}

output "cloudfront_distribution_id" {
  value = aws_cloudfront_distribution.app.id
}

output "github_deploy_role_arn" {
  description = "Set as the AWS_DEPLOY_ROLE_ARN GitHub environment variable."
  value       = aws_iam_role.github_deploy.arn
}

output "ecs_network_configuration" {
  description = "Value for the ECS_NETWORK_CONFIGURATION GitHub variable (drush deploy task)."
  value       = "awsvpcConfiguration={subnets=[${join(",", module.vpc.private_subnets)}],securityGroups=[${aws_security_group.ecs.id}],assignPublicIp=DISABLED}"
}

output "rds_endpoint" {
  value = aws_db_instance.main.address
}
