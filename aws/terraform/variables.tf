################################################################################
# General
################################################################################

variable "environment" {
  description = "Deployment environment (dev or prod)"
  type        = string

  validation {
    condition     = contains(["dev", "prod"], var.environment)
    error_message = "environment must be 'dev' or 'prod'."
  }
}

variable "app_name" {
  description = "Application name (CDK_APP_NAME equivalent)"
  type        = string
}

variable "project_name" {
  description = "Project name (CDK_PROJECT_NAME equivalent)"
  type        = string
}

variable "aws_region" {
  description = "AWS region"
  type        = string
  default     = "ap-northeast-1"
}

################################################################################
# Container / ECS
################################################################################

variable "docker_image_uri" {
  description = "ECR Docker image URI (set by build-and-push.sh)"
  type        = string
}

variable "container_port" {
  description = "Container port for the application"
  type        = number
  default     = 3000
}

variable "health_check_path" {
  description = "Health check path for ALB target group"
  type        = string
  default     = "/api/health"
}

variable "ecs_cpu" {
  description = "ECS task CPU units (dev=512, prod=1024)"
  type        = number
}

variable "ecs_memory" {
  description = "ECS task memory in MiB (dev=1024, prod=2048)"
  type        = number
}

variable "ecs_desired_count" {
  description = "ECS desired task count (dev=1, prod=2)"
  type        = number
}

variable "enable_autoscaling" {
  description = "Enable ECS auto scaling (dev=false, prod=true)"
  type        = bool
}

variable "ecs_min_capacity" {
  description = "ECS auto scaling minimum capacity (dev=1, prod=2)"
  type        = number
}

variable "ecs_max_capacity" {
  description = "ECS auto scaling maximum capacity (dev=1, prod=10)"
  type        = number
}

################################################################################
# Network
################################################################################

variable "vpc_cidr" {
  description = "VPC CIDR block"
  type        = string
  default     = "10.0.0.0/16"
}

################################################################################
# Database (RDS)
################################################################################

variable "db_instance_class" {
  description = "RDS instance class (dev=db.t3.micro, prod=db.t3.small)"
  type        = string
}

variable "db_name" {
  description = "Database name (defaults to <environment>nextjsdb if empty)"
  type        = string
  default     = ""
}

variable "db_backup_retention" {
  description = "RDS backup retention in days (dev=1, prod=7)"
  type        = number
}

variable "db_deletion_protection" {
  description = "Enable RDS deletion protection (dev=false, prod=true)"
  type        = bool
}

variable "db_performance_insights" {
  description = "Enable RDS Performance Insights (dev=false, prod=true)"
  type        = bool
}

################################################################################
# Logging
################################################################################

variable "log_retention_days" {
  description = "CloudWatch Logs retention in days (dev=3, prod=7)"
  type        = number
}

################################################################################
# Resource Protection
################################################################################

variable "protect_resources" {
  description = "Enable deletion protection for critical resources like Cognito (dev=false, prod=true)"
  type        = bool
}

################################################################################
# SES
################################################################################

variable "enable_ses" {
  description = "Enable SES email identity"
  type        = bool
  default     = false
}

variable "ses_from_email" {
  description = "SES sender email address"
  type        = string
  default     = ""
}

################################################################################
# WAF
################################################################################

variable "enable_waf" {
  description = "Enable WAF for CloudFront (AWS Managed Rules)"
  type        = bool
  default     = true
}

################################################################################
# Supabase
################################################################################

variable "supabase_url" {
  description = "Supabase project URL (NEXT_PUBLIC_SUPABASE_URL)"
  type        = string
  default     = ""
}

variable "supabase_publishable_key" {
  description = "Supabase publishable/anon key (NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY)"
  type        = string
  default     = ""
}

variable "supabase_secret_key" {
  description = "Supabase service role key (SUPABASE_SECRET_KEY)"
  type        = string
  default     = ""
  sensitive   = true
}

################################################################################
# Seed
################################################################################

variable "run_seed_on_deploy" {
  description = "Run database seed on deploy (for initial deployment only)"
  type        = bool
  default     = false
}
