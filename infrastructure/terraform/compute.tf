# --- Certificates and DNS -----------------------------------------------------

resource "aws_acm_certificate" "cloudfront" {
  provider          = aws.us_east_1
  domain_name       = local.app_domain
  validation_method = "DNS"
  lifecycle {
    create_before_destroy = true
  }
}

resource "aws_acm_certificate" "alb" {
  domain_name       = local.origin_domain
  validation_method = "DNS"
  lifecycle {
    create_before_destroy = true
  }
}

resource "aws_route53_record" "cert_validation" {
  for_each = {
    for dvo in concat(
      tolist(aws_acm_certificate.cloudfront.domain_validation_options),
      tolist(aws_acm_certificate.alb.domain_validation_options),
    ) : dvo.domain_name => dvo
  }
  zone_id         = data.aws_route53_zone.main.zone_id
  name            = each.value.resource_record_name
  type            = each.value.resource_record_type
  records         = [each.value.resource_record_value]
  ttl             = 300
  allow_overwrite = true
}

resource "aws_acm_certificate_validation" "cloudfront" {
  provider                = aws.us_east_1
  certificate_arn         = aws_acm_certificate.cloudfront.arn
  validation_record_fqdns = [aws_route53_record.cert_validation[local.app_domain].fqdn]
}

resource "aws_acm_certificate_validation" "alb" {
  certificate_arn         = aws_acm_certificate.alb.arn
  validation_record_fqdns = [aws_route53_record.cert_validation[local.origin_domain].fqdn]
}

resource "aws_route53_record" "app" {
  zone_id = data.aws_route53_zone.main.zone_id
  name    = local.app_domain
  type    = "A"
  alias {
    name                   = aws_cloudfront_distribution.app.domain_name
    zone_id                = aws_cloudfront_distribution.app.hosted_zone_id
    evaluate_target_health = false
  }
}

resource "aws_route53_record" "origin" {
  zone_id = data.aws_route53_zone.main.zone_id
  name    = local.origin_domain
  type    = "A"
  alias {
    name                   = aws_lb.main.dns_name
    zone_id                = aws_lb.main.zone_id
    evaluate_target_health = true
  }
}

# --- Application Load Balancer ------------------------------------------------

# Internet-facing by design: it is the CloudFront origin. Ingress is limited
# to the CloudFront prefix list and requests must carry X-Origin-Verify.
#trivy:ignore:AWS-0053
resource "aws_lb" "main" {
  name                       = local.name
  load_balancer_type         = "application"
  internal                   = false
  subnets                    = module.vpc.public_subnets
  security_groups            = [aws_security_group.alb.id]
  drop_invalid_header_fields = true
  enable_deletion_protection = local.production

  access_logs {
    bucket  = aws_s3_bucket.logs.id
    prefix  = "alb"
    enabled = true
  }
}

resource "aws_lb_target_group" "drupal" {
  name        = "${local.name}-drupal"
  port        = 8080
  protocol    = "HTTP"
  target_type = "ip"
  vpc_id      = module.vpc.vpc_id

  deregistration_delay = 30

  health_check {
    path                = "/api/health"
    matcher             = "200"
    interval            = 15
    healthy_threshold   = 2
    unhealthy_threshold = 3
  }
}

resource "aws_lb_listener" "https" {
  load_balancer_arn = aws_lb.main.arn
  port              = 443
  protocol          = "HTTPS"
  ssl_policy        = "ELBSecurityPolicy-TLS13-1-2-2021-06"
  certificate_arn   = aws_acm_certificate_validation.alb.certificate_arn

  # Requests without the CloudFront secret header are rejected.
  default_action {
    type = "fixed-response"
    fixed_response {
      content_type = "text/plain"
      message_body = "Forbidden"
      status_code  = "403"
    }
  }
}

resource "aws_lb_listener_rule" "from_cloudfront" {
  listener_arn = aws_lb_listener.https.arn
  priority     = 10
  action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.drupal.arn
  }
  condition {
    http_header {
      http_header_name = "X-Origin-Verify"
      values           = [random_password.origin_verify.result]
    }
  }
}

# --- ECS Fargate ----------------------------------------------------------------

resource "aws_ecs_cluster" "main" {
  name = local.name
  setting {
    name  = "containerInsights"
    value = "enabled"
  }
}

resource "aws_cloudwatch_log_group" "drupal" {
  name              = "/ecs/${local.name}/drupal"
  retention_in_days = local.production ? 90 : 30
}

resource "aws_ecs_task_definition" "drupal" {
  family                   = "${local.name}-drupal"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = var.drupal_cpu
  memory                   = var.drupal_memory
  execution_role_arn       = aws_iam_role.task_execution.arn
  task_role_arn            = aws_iam_role.task.arn

  runtime_platform {
    operating_system_family = "LINUX"
    cpu_architecture        = "ARM64"
  }

  volume {
    name = "private-files"
    efs_volume_configuration {
      file_system_id     = aws_efs_file_system.private.id
      transit_encryption = "ENABLED"
      authorization_config {
        access_point_id = aws_efs_access_point.private.id
        iam             = "ENABLED"
      }
    }
  }

  container_definitions = jsonencode([{
    name         = "drupal"
    image        = "${aws_ecr_repository.drupal.repository_url}:${var.image_tag}"
    essential    = true
    portMappings = [{ containerPort = 8080, protocol = "tcp" }]
    mountPoints  = [{ sourceVolume = "private-files", containerPath = "/var/www/private" }]
    environment = [
      { name = "HRFLOW_ENV", value = var.environment },
      { name = "DRUPAL_DB_HOST", value = aws_db_instance.main.address },
      { name = "DRUPAL_DB_NAME", value = aws_db_instance.main.db_name },
      { name = "DRUPAL_DB_USER", value = aws_db_instance.main.username },
      { name = "DRUPAL_TRUSTED_HOSTS", value = "^${replace(local.app_domain, ".", "\\.")}$,^${replace(local.origin_domain, ".", "\\.")}$" },
      { name = "DRUPAL_REVERSE_PROXY_ADDRESSES", value = var.vpc_cidr },
      { name = "DRUPAL_PRIVATE_PATH", value = "/var/www/private" },
      { name = "REDIS_HOST", value = "tls://${aws_elasticache_replication_group.main.primary_endpoint_address}" },
    ]
    secrets = [
      { name = "DRUPAL_DB_PASSWORD", valueFrom = "${aws_db_instance.main.master_user_secret[0].secret_arn}:password::" },
      { name = "DRUPAL_HASH_SALT", valueFrom = "${aws_secretsmanager_secret.drupal.arn}:hash_salt::" },
    ]
    readonlyRootFilesystem = false
    logConfiguration = {
      logDriver = "awslogs"
      options = {
        awslogs-group         = aws_cloudwatch_log_group.drupal.name
        awslogs-region        = var.aws_region
        awslogs-stream-prefix = "drupal"
      }
    }
    healthCheck = {
      command     = ["CMD-SHELL", "php -r 'exit(@file_get_contents(\"http://127.0.0.1:8080/api/health\") === false ? 1 : 0);'"]
      interval    = 30
      timeout     = 5
      retries     = 3
      startPeriod = 60
    }
  }])
}

resource "aws_ecs_service" "drupal" {
  name                   = "${local.name}-drupal"
  cluster                = aws_ecs_cluster.main.id
  task_definition        = aws_ecs_task_definition.drupal.arn
  desired_count          = var.drupal_min_tasks
  launch_type            = "FARGATE"
  enable_execute_command = !local.production

  network_configuration {
    subnets          = module.vpc.private_subnets
    security_groups  = [aws_security_group.ecs.id]
    assign_public_ip = false
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.drupal.arn
    container_name   = "drupal"
    container_port   = 8080
  }

  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }
  deployment_minimum_healthy_percent = 100
  deployment_maximum_percent         = 200
  health_check_grace_period_seconds  = 60

  # CI deploys new task definition revisions; do not fight it.
  lifecycle {
    ignore_changes = [task_definition, desired_count]
  }

  depends_on = [aws_lb_listener.https, aws_efs_mount_target.private]
}

resource "aws_appautoscaling_target" "drupal" {
  service_namespace  = "ecs"
  resource_id        = "service/${aws_ecs_cluster.main.name}/${aws_ecs_service.drupal.name}"
  scalable_dimension = "ecs:service:DesiredCount"
  min_capacity       = var.drupal_min_tasks
  max_capacity       = var.drupal_max_tasks
}

resource "aws_appautoscaling_policy" "drupal_cpu" {
  name               = "${local.name}-cpu"
  policy_type        = "TargetTrackingScaling"
  service_namespace  = aws_appautoscaling_target.drupal.service_namespace
  resource_id        = aws_appautoscaling_target.drupal.resource_id
  scalable_dimension = aws_appautoscaling_target.drupal.scalable_dimension
  target_tracking_scaling_policy_configuration {
    target_value = 60
    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageCPUUtilization"
    }
  }
}
