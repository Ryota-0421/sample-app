################################################################################
# ECS Task Execution Role (used to pull images and start containers)
################################################################################

data "aws_iam_policy_document" "ecs_tasks_assume_role" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["ecs-tasks.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "ecs_task_execution" {
  name               = "${local.prefix}-ecs-task-execution"
  assume_role_policy = data.aws_iam_policy_document.ecs_tasks_assume_role.json

  tags = {
    Name = "${local.prefix}-ecs-task-execution"
  }
}

resource "aws_iam_role_policy_attachment" "ecs_task_execution_policy" {
  role       = aws_iam_role.ecs_task_execution.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

################################################################################
# Secrets Manager Access for Task Execution Role
################################################################################

data "aws_iam_policy_document" "ecs_secrets_access" {
  statement {
    actions = ["secretsmanager:GetSecretValue"]
    resources = [
      aws_secretsmanager_secret.db_credentials.arn,
      aws_secretsmanager_secret.app_secrets.arn,
    ]
  }
}

resource "aws_iam_policy" "ecs_secrets_access" {
  name   = "${local.prefix}-ecs-secrets-access"
  policy = data.aws_iam_policy_document.ecs_secrets_access.json

  tags = {
    Name = "${local.prefix}-ecs-secrets-access"
  }
}

resource "aws_iam_role_policy_attachment" "ecs_secrets_access" {
  role       = aws_iam_role.ecs_task_execution.name
  policy_arn = aws_iam_policy.ecs_secrets_access.arn
}

################################################################################
# ECS Task Role (permissions available to the running container)
################################################################################

resource "aws_iam_role" "ecs_task" {
  name               = "${local.prefix}-ecs-task"
  assume_role_policy = data.aws_iam_policy_document.ecs_tasks_assume_role.json

  tags = {
    Name = "${local.prefix}-ecs-task"
  }
}

################################################################################
# Cognito Admin API Policy for Task Role
################################################################################

data "aws_iam_policy_document" "cognito_admin" {
  statement {
    actions = [
      "cognito-idp:AdminInitiateAuth",
      "cognito-idp:AdminCreateUser",
      "cognito-idp:AdminSetUserPassword",
      "cognito-idp:AdminUpdateUserAttributes",
      "cognito-idp:AdminGetUser",
      "cognito-idp:AdminDeleteUser",
      "cognito-idp:AdminResetUserPassword",
    ]
    resources = [aws_cognito_user_pool.main.arn]
  }
}

resource "aws_iam_policy" "cognito_admin" {
  name   = "${local.prefix}-cognito-admin"
  policy = data.aws_iam_policy_document.cognito_admin.json

  tags = {
    Name = "${local.prefix}-cognito-admin"
  }
}

resource "aws_iam_role_policy_attachment" "cognito_admin" {
  role       = aws_iam_role.ecs_task.name
  policy_arn = aws_iam_policy.cognito_admin.arn
}
