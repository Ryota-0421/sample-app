# Development environment
environment = "dev"

# Application
app_name     = "MyApp"
project_name = "my-project"

# Network
vpc_cidr = "10.0.0.0/16"

# Database
db_instance_class      = "db.t3.micro"
db_backup_retention    = 1
db_deletion_protection = false
db_performance_insights = false

# ECS
ecs_cpu           = 512
ecs_memory        = 1024
ecs_desired_count = 1
enable_autoscaling = false
ecs_min_capacity  = 1
ecs_max_capacity  = 1

# Logging
log_retention_days = 3

# Protection
protect_resources = false

# SES (disabled by default)
enable_ses     = false
ses_from_email = ""

# WAF
enable_waf = true

# Seed
run_seed_on_deploy = false
