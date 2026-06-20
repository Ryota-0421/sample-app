################################################################################
# General
################################################################################

output "app_name" {
  value       = var.app_name
  description = "Application name"
}

output "project_name" {
  value       = var.project_name
  description = "Project name"
}

################################################################################
# CloudFront
################################################################################

output "cloudfront_url" {
  value       = "https://${aws_cloudfront_distribution.main.domain_name}"
  description = "CloudFront HTTPS URL"
}

output "cloudfront_distribution_id" {
  value       = aws_cloudfront_distribution.main.id
  description = "CloudFront Distribution ID"
}

################################################################################
# ALB
################################################################################

output "load_balancer_url" {
  value       = "http://${aws_lb.main.dns_name}"
  description = "ALB URL (HTTP only)"
}

################################################################################
# Database
################################################################################

output "database_endpoint" {
  value       = aws_db_instance.main.endpoint
  description = "RDS instance endpoint"
  sensitive   = true
}

output "database_secret_name" {
  value       = aws_secretsmanager_secret.db_credentials.name
  description = "Database credentials secret name"
}

################################################################################
# Cognito
################################################################################

output "cognito_user_pool_id" {
  value       = aws_cognito_user_pool.main.id
  description = "Cognito User Pool ID"
}

output "cognito_client_id" {
  value       = aws_cognito_user_pool_client.main.id
  description = "Cognito User Pool Client ID"
}

output "cognito_region" {
  value       = var.aws_region
  description = "Cognito Region"
}

output "cognito_domain" {
  value       = "${aws_cognito_user_pool_domain.main.domain}.auth.${var.aws_region}.amazoncognito.com"
  description = "Cognito User Pool Domain"
}

################################################################################
# ECS
################################################################################

output "ecs_cluster_name" {
  value       = aws_ecs_cluster.main.name
  description = "ECS Cluster name"
}

output "ecs_service_name" {
  value       = aws_ecs_service.app.name
  description = "ECS Service name"
}

################################################################################
# ECR
################################################################################

output "ecr_repository_url" {
  value       = aws_ecr_repository.app.repository_url
  description = "ECR Repository URL"
}

################################################################################
# SES
################################################################################

output "ses_from_email" {
  value       = var.enable_ses ? var.ses_from_email : ""
  description = "SES sender email address"
}
