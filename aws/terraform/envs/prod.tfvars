# Production environment
environment = "prod"

# Application
app_name     = "MyApp"
project_name = "my-project"

# Network
vpc_cidr = "10.0.0.0/16"

# Database
db_instance_class      = "db.t3.small"
db_backup_retention    = 7
db_deletion_protection = true
db_performance_insights = true

# ECS
ecs_cpu           = 1024
ecs_memory        = 2048
ecs_desired_count = 2
enable_autoscaling = true
ecs_min_capacity  = 2
ecs_max_capacity  = 10

# Logging
log_retention_days = 7

# Protection
protect_resources = true

# SES (disabled by default)
enable_ses     = false
ses_from_email = ""

# WAF
enable_waf = true

# Seed
run_seed_on_deploy = false
