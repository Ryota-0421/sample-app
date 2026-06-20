################################################################################
# SES Email Identity (optional)
################################################################################

resource "aws_ses_email_identity" "main" {
  count = var.enable_ses ? 1 : 0

  email = var.ses_from_email
}

################################################################################
# Cognito User Pool
################################################################################

data "aws_region" "current" {}

resource "aws_cognito_user_pool" "main" {
  name                     = "${var.environment}-user-pool"
  auto_verified_attributes = ["email"]
  username_attributes      = ["email"]
  deletion_protection      = var.protect_resources ? "ACTIVE" : "INACTIVE"

  # Self sign-up
  admin_create_user_config {
    allow_admin_create_user_only = false
  }

  # Password policy
  password_policy {
    minimum_length                   = 8
    require_lowercase                = true
    require_uppercase                = false
    require_numbers                  = false
    require_symbols                  = false
    temporary_password_validity_days = 7
  }

  # Account recovery: email only
  account_recovery_setting {
    recovery_mechanism {
      name     = "verified_email"
      priority = 1
    }
  }

  # Email configuration: SES or Cognito default
  dynamic "email_configuration" {
    for_each = var.enable_ses ? [1] : []
    content {
      email_sending_account = "DEVELOPER"
      from_email_address    = var.ses_from_email
      source_arn            = aws_ses_email_identity.main[0].arn
    }
  }

  tags = {
    Name = "${local.prefix}-user-pool"
  }
}

################################################################################
# Cognito User Pool Client
################################################################################

resource "aws_cognito_user_pool_client" "main" {
  name         = "${var.environment}-app-client"
  user_pool_id = aws_cognito_user_pool.main.id

  explicit_auth_flows = [
    "ALLOW_USER_PASSWORD_AUTH",
    "ALLOW_USER_SRP_AUTH",
    "ALLOW_ADMIN_USER_PASSWORD_AUTH",
  ]

  generate_secret = false
}

################################################################################
# Cognito User Pool Domain
################################################################################

resource "random_id" "cognito_domain_suffix" {
  byte_length = 4
}

resource "aws_cognito_user_pool_domain" "main" {
  domain       = "${local.prefix}-${random_id.cognito_domain_suffix.hex}"
  user_pool_id = aws_cognito_user_pool.main.id
}
