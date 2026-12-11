# --- RDS MariaDB ------------------------------------------------------------

resource "aws_db_parameter_group" "mariadb" {
  name   = "${local.name}-mariadb"
  family = "mariadb10.11"

  parameter {
    name  = "require_secure_transport"
    value = "1"
  }
  parameter {
    name  = "max_allowed_packet"
    value = "67108864"
  }
}

resource "aws_db_instance" "main" {
  identifier     = local.name
  engine         = "mariadb"
  engine_version = "10.11"
  instance_class = var.db_instance_class

  allocated_storage     = 20
  max_allocated_storage = 100
  storage_type          = "gp3"
  storage_encrypted     = true
  kms_key_id            = aws_kms_key.data.arn

  db_name  = "drupal"
  username = "drupal"
  # Password generated and rotated by RDS in Secrets Manager.
  manage_master_user_password   = true
  master_user_secret_kms_key_id = aws_kms_key.data.key_id

  db_subnet_group_name   = module.vpc.database_subnet_group_name
  vpc_security_group_ids = [aws_security_group.rds.id]
  parameter_group_name   = aws_db_parameter_group.mariadb.name
  multi_az               = var.db_multi_az
  publicly_accessible    = false

  backup_retention_period   = var.db_backup_retention_days
  backup_window             = "03:00-04:00"
  maintenance_window        = "sun:04:30-sun:05:30"
  copy_tags_to_snapshot     = true
  deletion_protection       = local.production
  skip_final_snapshot       = !local.production
  final_snapshot_identifier = local.production ? "${local.name}-final" : null

  performance_insights_enabled    = true
  performance_insights_kms_key_id = aws_kms_key.data.arn
  enabled_cloudwatch_logs_exports = ["error", "slowquery"]
  auto_minor_version_upgrade      = true
}

# --- ElastiCache Redis ------------------------------------------------------

resource "aws_elasticache_subnet_group" "main" {
  name       = local.name
  subnet_ids = module.vpc.private_subnets
}

resource "aws_elasticache_replication_group" "main" {
  replication_group_id       = local.name
  description                = "HRFlow Drupal cache"
  engine                     = "redis"
  engine_version             = "7.1"
  node_type                  = var.redis_node_type
  num_cache_clusters         = local.production ? 2 : 1
  automatic_failover_enabled = local.production
  subnet_group_name          = aws_elasticache_subnet_group.main.name
  security_group_ids         = [aws_security_group.redis.id]
  at_rest_encryption_enabled = true
  transit_encryption_enabled = true
  snapshot_retention_limit   = local.production ? 3 : 0
}

# --- EFS for Drupal private files (shared by all tasks) ---------------------

resource "aws_efs_file_system" "private" {
  creation_token   = "${local.name}-private"
  encrypted        = true
  kms_key_id       = aws_kms_key.data.arn
  performance_mode = "generalPurpose"
  throughput_mode  = "elastic"

  lifecycle_policy {
    transition_to_ia = "AFTER_30_DAYS"
  }
  tags = { Name = "${local.name}-private-files" }
}

resource "aws_efs_backup_policy" "private" {
  file_system_id = aws_efs_file_system.private.id
  backup_policy {
    status = "ENABLED"
  }
}

resource "aws_efs_mount_target" "private" {
  count           = length(module.vpc.private_subnets)
  file_system_id  = aws_efs_file_system.private.id
  subnet_id       = module.vpc.private_subnets[count.index]
  security_groups = [aws_security_group.efs.id]
}

resource "aws_efs_access_point" "private" {
  file_system_id = aws_efs_file_system.private.id
  posix_user {
    uid = 33 # www-data
    gid = 33
  }
  root_directory {
    path = "/private"
    creation_info {
      owner_uid   = 33
      owner_gid   = 33
      permissions = "0750"
    }
  }
}

# --- Secrets ------------------------------------------------------------------

resource "random_password" "hash_salt" {
  length  = 64
  special = false
}

resource "aws_secretsmanager_secret" "drupal" {
  name                    = "${local.name}/drupal"
  description             = "Drupal hash salt and app secrets"
  recovery_window_in_days = local.production ? 30 : 0
  kms_key_id              = aws_kms_key.data.arn
}

resource "aws_secretsmanager_secret_version" "drupal" {
  secret_id = aws_secretsmanager_secret.drupal.id
  secret_string = jsonencode({
    hash_salt = random_password.hash_salt.result
  })
}
