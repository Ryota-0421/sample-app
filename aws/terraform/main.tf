################################################################################
# Terraform Settings
################################################################################

terraform {
  required_version = ">= 1.4"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.0"
    }
  }

  backend "s3" {
    # bucket, key, region は -backend-config で環境ごとに設定
    encrypt      = true
    use_lockfile = true
  }
}

################################################################################
# Providers
################################################################################

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = local.common_tags
  }
}

provider "aws" {
  alias  = "us_east_1"
  region = "us-east-1"

  default_tags {
    tags = local.common_tags
  }
}

################################################################################
# Locals
################################################################################

locals {
  prefix = lower("${var.app_name}-${var.environment}")
  is_dev = var.environment == "dev"

  common_tags = {
    Environment = var.environment
    Project     = var.project_name
    AppName     = var.app_name
    ManagedBy   = "Terraform"
  }

  db_name = var.db_name != "" ? var.db_name : "${var.environment}nextjsdb"
}
