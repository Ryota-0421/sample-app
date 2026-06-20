################################################################################
# Random DB Password
################################################################################

resource "random_password" "db_password" {
  length  = 32
  special = false # CDK: excludePunctuation: true
}

################################################################################
# DB Credentials Secret
################################################################################

resource "aws_secretsmanager_secret" "db_credentials" {
  name                    = "${var.environment}-db-credentials"
  recovery_window_in_days = local.is_dev ? 0 : 30

  tags = {
    Name = "${local.prefix}-db-credentials"
  }
}

resource "aws_secretsmanager_secret_version" "db_credentials" {
  secret_id = aws_secretsmanager_secret.db_credentials.id
  secret_string = jsonencode({
    username = "postgres"
    password = random_password.db_password.result
  })
}

################################################################################
# App Secrets (includes RDS endpoint)
################################################################################

resource "aws_secretsmanager_secret" "app_secrets" {
  name                    = "${var.environment}-app-secrets"
  recovery_window_in_days = local.is_dev ? 0 : 30

  tags = {
    Name = "${local.prefix}-app-secrets"
  }
}

resource "aws_secretsmanager_secret_version" "app_secrets" {
  secret_id = aws_secretsmanager_secret.app_secrets.id
  secret_string = jsonencode({
    POSTGRES_URL        = "postgresql://postgres:${random_password.db_password.result}@${aws_db_instance.main.endpoint}/${local.db_name}?sslmode=require"
    DIRECT_URL          = "postgresql://postgres:${random_password.db_password.result}@${aws_db_instance.main.endpoint}/${local.db_name}?sslmode=require"
    SUPABASE_SECRET_KEY = var.supabase_secret_key
  })
}

################################################################################
# DB Subnet Group
################################################################################

resource "aws_db_subnet_group" "main" {
  name       = "${local.prefix}-db-subnet-group"
  subnet_ids = aws_subnet.private_isolated[*].id

  tags = {
    Name = "${local.prefix}-db-subnet-group"
  }
}

################################################################################
# RDS Enhanced Monitoring IAM Role (prod only)
################################################################################

resource "aws_iam_role" "rds_monitoring" {
  count = local.is_dev ? 0 : 1

  name = "${local.prefix}-rds-monitoring-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          Service = "monitoring.rds.amazonaws.com"
        }
      }
    ]
  })

  tags = {
    Name = "${local.prefix}-rds-monitoring-role"
  }
}

resource "aws_iam_role_policy_attachment" "rds_monitoring" {
  count = local.is_dev ? 0 : 1

  role       = aws_iam_role.rds_monitoring[0].name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonRDSEnhancedMonitoringRole"
}

################################################################################
# RDS PostgreSQL Instance
################################################################################

resource "aws_db_instance" "main" {
  identifier = "${local.prefix}-db"

  # Engine
  engine         = "postgres"
  engine_version = "15"

  # Instance
  instance_class    = var.db_instance_class
  allocated_storage = 20

  # Database
  db_name  = local.db_name
  username = "postgres"
  password = random_password.db_password.result

  # Network
  db_subnet_group_name   = aws_db_subnet_group.main.name
  vpc_security_group_ids = [aws_security_group.rds.id]

  # Encryption
  storage_encrypted = true

  # Backup
  backup_retention_period = var.db_backup_retention

  # Protection
  deletion_protection = var.db_deletion_protection

  # Snapshot
  skip_final_snapshot       = local.is_dev
  final_snapshot_identifier = local.is_dev ? null : "${local.prefix}-final-snapshot"

  # Performance & Monitoring
  performance_insights_enabled    = var.db_performance_insights
  enabled_cloudwatch_logs_exports = ["postgresql"]
  monitoring_interval             = local.is_dev ? 0 : 60
  monitoring_role_arn             = local.is_dev ? null : aws_iam_role.rds_monitoring[0].arn

  # Dev-specific settings
  delete_automated_backups = local.is_dev
  apply_immediately        = local.is_dev

  tags = {
    Name = "${local.prefix}-db"
  }
}
