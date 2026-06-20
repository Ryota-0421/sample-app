#!/bin/bash
# Docker イメージのビルドと ECR プッシュ

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TF_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
PROJECT_ROOT="$(cd "$TF_DIR/../.." && pwd)"

source "$SCRIPT_DIR/common.sh"

# 引数
ENV=${1:-dev}
validate_env "$ENV" || exit 1

# .env 読み込み
load_env "$TF_DIR" || exit 1

# AWS認証
setup_aws_auth || exit 1

APP_NAME=${TF_APP_NAME:-MyApp}
PREFIX=$(echo "${APP_NAME}-${ENV}" | tr '[:upper:]' '[:lower:]')
ECR_REPO="${PREFIX}-app"
IMAGE_TAG=${2:-latest}

# ECRリポジトリのURLを取得
ECR_URI="${ACCOUNT_ID}.dkr.ecr.${REGION}.amazonaws.com/${ECR_REPO}"

log_info "Docker イメージをビルドしています..."
log_info "  リポジトリ: $ECR_URI"
log_info "  タグ: $IMAGE_TAG"

# ECR ログイン
aws ecr get-login-password --region "$REGION" | docker login --username AWS --password-stdin "${ACCOUNT_ID}.dkr.ecr.${REGION}.amazonaws.com"

# プロジェクトルートの .env からビルド用環境変数を読み込み
PROJECT_ENV_FILE="$PROJECT_ROOT/.env"
if [ -f "$PROJECT_ENV_FILE" ]; then
    NEXT_PUBLIC_SUPABASE_URL=$(grep '^NEXT_PUBLIC_SUPABASE_URL=' "$PROJECT_ENV_FILE" | cut -d'=' -f2-)
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=$(grep '^NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=' "$PROJECT_ENV_FILE" | cut -d'=' -f2-)
    SUPABASE_SECRET_KEY=$(grep '^SUPABASE_SECRET_KEY=' "$PROJECT_ENV_FILE" | cut -d'=' -f2-)
    log_info "プロジェクトの .env からビルド引数を読み込みました"
fi

# Terraform output から Cognito 設定を取得
if [ -z "${COGNITO_USER_POOL_ID:-}" ] || [ -z "${COGNITO_CLIENT_ID:-}" ]; then
    log_info "Terraform output から Cognito 設定を取得中..."
    COGNITO_USER_POOL_ID=$(cd "$TF_DIR" && terraform output -raw cognito_user_pool_id 2>/dev/null || echo "")
    COGNITO_CLIENT_ID=$(cd "$TF_DIR" && terraform output -raw cognito_client_id 2>/dev/null || echo "")
    COGNITO_REGION=$(cd "$TF_DIR" && terraform output -raw cognito_region 2>/dev/null || echo "ap-northeast-1")
fi

if [ -z "$COGNITO_USER_POOL_ID" ] || [ -z "$COGNITO_CLIENT_ID" ]; then
    log_warn "Cognito 設定を取得できませんでした。先に provision を実行してください。"
fi

log_info "Cognito User Pool ID: ${COGNITO_USER_POOL_ID:-未設定}"
log_info "Cognito Client ID: ${COGNITO_CLIENT_ID:-未設定}"

# Docker ビルド (linux/arm64 - Graviton対応)
docker build --platform linux/arm64 \
    --build-arg NEXT_PUBLIC_SUPABASE_URL="${NEXT_PUBLIC_SUPABASE_URL:-}" \
    --build-arg NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY="${NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY:-}" \
    --build-arg SUPABASE_SECRET_KEY="${SUPABASE_SECRET_KEY:-}" \
    --build-arg NEXT_PUBLIC_AUTH_PROVIDER="cognito" \
    --build-arg NEXT_PUBLIC_COGNITO_USER_POOL_ID="${COGNITO_USER_POOL_ID:-}" \
    --build-arg NEXT_PUBLIC_COGNITO_CLIENT_ID="${COGNITO_CLIENT_ID:-}" \
    --build-arg NEXT_PUBLIC_COGNITO_REGION="${COGNITO_REGION:-ap-northeast-1}" \
    -t "${ECR_URI}:${IMAGE_TAG}" -f "$PROJECT_ROOT/Dockerfile" "$PROJECT_ROOT"

# ECR プッシュ
docker push "${ECR_URI}:${IMAGE_TAG}"

# 環境変数にイメージURIをエクスポート（deploy.shから参照）
export TF_VAR_docker_image_uri="${ECR_URI}:${IMAGE_TAG}"
log_info "イメージURI: $TF_VAR_docker_image_uri"

echo ""
log_info "Docker イメージのビルドとプッシュが完了しました"
