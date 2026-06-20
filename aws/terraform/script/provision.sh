#!/bin/bash
# Terraform インフラプロビジョニングスクリプト

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TF_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
PROJECT_ROOT="$(cd "$TF_DIR/../.." && pwd)"

source "$SCRIPT_DIR/common.sh"

# 引数解析
ENV=${1:-dev}
validate_env "$ENV" || exit 1

# .env 読み込み
load_env "$TF_DIR" || exit 1

# AWS認証
setup_aws_auth || exit 1

# Terraform確認
ensure_terraform

APP_NAME=${TF_APP_NAME:-MyApp}
BUCKET_NAME=${TF_STATE_BUCKET}
PREFIX=$(echo "${APP_NAME}-${ENV}" | tr '[:upper:]' '[:lower:]')
ECR_REPO="${PREFIX}-app"

# プロジェクトルートの .env からアプリケーション環境変数を読み込み
PROJECT_ENV_FILE="$PROJECT_ROOT/.env"
if [ -f "$PROJECT_ENV_FILE" ]; then
    log_info "プロジェクト .env からアプリケーション環境変数を読み込み中..."
    SUPABASE_URL=$(grep '^NEXT_PUBLIC_SUPABASE_URL=' "$PROJECT_ENV_FILE" | cut -d'=' -f2-)
    SUPABASE_KEY=$(grep '^NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=' "$PROJECT_ENV_FILE" | cut -d'=' -f2-)
    SUPABASE_SECRET=$(grep '^SUPABASE_SECRET_KEY=' "$PROJECT_ENV_FILE" | cut -d'=' -f2-)
    [ -n "$SUPABASE_URL" ] && export TF_VAR_supabase_url="$SUPABASE_URL"
    [ -n "$SUPABASE_KEY" ] && export TF_VAR_supabase_publishable_key="$SUPABASE_KEY"
    [ -n "$SUPABASE_SECRET" ] && export TF_VAR_supabase_secret_key="$SUPABASE_SECRET"
fi

log_info "プロビジョニング情報:"
log_info "  環境: $ENV"
log_info "  アカウント: $ACCOUNT_ID"
log_info "  リージョン: $REGION"
log_info "  App名: $APP_NAME"

# Terraform init
cd "$TF_DIR"
log_info "Terraform init を実行中..."
terraform init \
    -backend-config="bucket=${BUCKET_NAME}" \
    -backend-config="key=${ENV}/terraform.tfstate" \
    -backend-config="region=${REGION}" \
    -reconfigure

# docker_image_uri を解決（既存イメージ or デフォルト）
ECR_URI="${ACCOUNT_ID}.dkr.ecr.${REGION}.amazonaws.com/${ECR_REPO}"
LATEST_TAG=$(aws ecr describe-images --repository-name "$ECR_REPO" --region "$REGION" \
    --query 'sort_by(imageDetails,& imagePushedAt)[-1].imageTags[0]' --output text 2>/dev/null || echo "")

if [ -n "$LATEST_TAG" ] && [ "$LATEST_TAG" != "None" ]; then
    export TF_VAR_docker_image_uri="${ECR_URI}:${LATEST_TAG}"
    log_info "既存イメージを使用: ${ECR_URI}:${LATEST_TAG}"
else
    export TF_VAR_docker_image_uri="${ECR_URI}:latest"
    log_info "デフォルトイメージURIを使用: ${ECR_URI}:latest"
fi

# Terraform plan
log_info "Terraform plan を実行中..."
terraform plan -var-file="envs/${ENV}.tfvars" -out=tfplan

# プロビジョニング確認
echo ""
if [[ "$ENV" == "prod" ]]; then
    log_warn "本番環境にプロビジョニングしようとしています。"
    read -p "上記のplanを確認しました。続行しますか? (yes/no): " -r
    if [[ ! $REPLY =~ ^[Yy][Ee][Ss]$ ]]; then
        log_info "プロビジョニングをキャンセルしました。"
        rm -f tfplan
        exit 0
    fi
else
    log_info "dev環境: 自動でプロビジョニングを続行します。"
fi

# Terraform apply
log_info "Terraform apply を実行中..."
terraform apply tfplan
rm -f tfplan

log_info "プロビジョニングが完了しました！"

# 出力値の取得
CLOUDFRONT_URL=$(terraform output -raw cloudfront_url 2>/dev/null || echo "")
ALB_URL=$(terraform output -raw load_balancer_url 2>/dev/null || echo "")
COGNITO_USER_POOL_ID=$(terraform output -raw cognito_user_pool_id 2>/dev/null || echo "")
COGNITO_CLIENT_ID=$(terraform output -raw cognito_client_id 2>/dev/null || echo "")

log_info ""
log_info "プロビジョニング結果:"
[ -n "$CLOUDFRONT_URL" ] && log_info "  CloudFront (HTTPS): $CLOUDFRONT_URL"
[ -n "$ALB_URL" ] && log_info "  Load Balancer (HTTP): $ALB_URL"
[ -n "$COGNITO_USER_POOL_ID" ] && log_info "  Cognito User Pool ID: $COGNITO_USER_POOL_ID"
[ -n "$COGNITO_CLIENT_ID" ] && log_info "  Cognito Client ID: $COGNITO_CLIENT_ID"

# 追加の出力値を取得
DB_ENDPOINT=$(terraform output -raw database_endpoint 2>/dev/null || echo "")
COGNITO_REGION=$(terraform output -raw cognito_region 2>/dev/null || echo "")
COGNITO_DOMAIN=$(terraform output -raw cognito_domain 2>/dev/null || echo "")

# =============================================================================
# .env 同期（プロジェクトルートの .env にプロビジョニング情報を反映）
# =============================================================================
log_info ""
log_info "プロジェクトルートの .env にプロビジョニング情報を同期中..."

ROOT_ENV_FILE="$PROJECT_ROOT/.env"

# .env ファイルの特定キーを更新する関数
update_env_value() {
    local file=$1
    local key=$2
    local value=$3

    if [ ! -f "$file" ]; then
        log_warn ".env ファイルが見つかりません: $file"
        return 1
    fi

    if [ -z "$value" ]; then
        return 0
    fi

    if grep -q "^${key}=" "$file"; then
        if [[ "$OSTYPE" == "darwin"* ]]; then
            sed -i '' "s|^${key}=.*|${key}=${value}|" "$file"
        else
            sed -i "s|^${key}=.*|${key}=${value}|" "$file"
        fi
        log_info "  ${key} を更新しました"
    else
        echo "${key}=${value}" >> "$file"
        log_info "  ${key} を追加しました"
    fi
}

if [ -f "$ROOT_ENV_FILE" ]; then
    # Cognito 情報を同期
    [ -n "$COGNITO_USER_POOL_ID" ] && update_env_value "$ROOT_ENV_FILE" "NEXT_PUBLIC_COGNITO_USER_POOL_ID" "$COGNITO_USER_POOL_ID"
    [ -n "$COGNITO_CLIENT_ID" ] && update_env_value "$ROOT_ENV_FILE" "NEXT_PUBLIC_COGNITO_CLIENT_ID" "$COGNITO_CLIENT_ID"
    [ -n "$COGNITO_REGION" ] && update_env_value "$ROOT_ENV_FILE" "NEXT_PUBLIC_COGNITO_REGION" "$COGNITO_REGION"

    # CORS URL を CloudFront URL に同期
    [ -n "$CLOUDFRONT_URL" ] && update_env_value "$ROOT_ENV_FILE" "CORS_ORIGIN_URL" "$CLOUDFRONT_URL"

    log_info ".env の同期が完了しました"
else
    log_warn "プロジェクトルートに .env が見つかりません: $ROOT_ENV_FILE"
fi

# =============================================================================
# README へのプロビジョニング情報追記
# =============================================================================
log_info "README.md にプロビジョニング情報を追記しています..."

README_FILE="$PROJECT_ROOT/README.md"

if [ -f "$README_FILE" ]; then
    # プロビジョニング情報セクションのマーカー
    if [[ "$ENV" == "dev" ]]; then
        SECTION_MARKER="## AWS Terraform デプロイ情報（開発環境）"
    else
        SECTION_MARKER="## AWS Terraform デプロイ情報（本番環境）"
    fi

    # 既存のセクションを削除
    if grep -q "^${SECTION_MARKER}$" "$README_FILE"; then
        if [[ "$OSTYPE" == "darwin"* ]]; then
            sed -i '' "/^${SECTION_MARKER}$/,/^## /{ /^${SECTION_MARKER}$/d; /^## /!d; }" "$README_FILE"
        else
            sed -i "/^${SECTION_MARKER}$/,/^## /{ /^${SECTION_MARKER}$/d; /^## /!d; }" "$README_FILE"
        fi
    fi

    # 新しいプロビジョニング情報
    DEPLOY_INFO="
${SECTION_MARKER}

**最終デプロイ日時:** $(date '+%Y-%m-%d %H:%M:%S')

**デプロイURL:**
- CloudFront (HTTPS): ${CLOUDFRONT_URL:-取得中}
- ALB (HTTP): ${ALB_URL:-取得中}

**Cognito:**
- User Pool ID: ${COGNITO_USER_POOL_ID:-取得中}
- Client ID: ${COGNITO_CLIENT_ID:-取得中}
- Region: ${COGNITO_REGION:-ap-northeast-1}
- Domain: ${COGNITO_DOMAIN}

**Database:**
- Endpoint: ${DB_ENDPOINT:-取得中}

"

    # "## 共通" の後に挿入
    if grep -q "^## 共通$" "$README_FILE"; then
        awk -v section="## 共通" -v info="$DEPLOY_INFO" '
            /^## 共通$/ { print; found=1; next }
            found && /^$/ && !inserted { print info; inserted=1 }
            { print }
        ' "$README_FILE" > "$README_FILE.tmp" && mv "$README_FILE.tmp" "$README_FILE"
        log_info "README.md にプロビジョニング情報を追記しました"
    else
        # "## 共通" セクションがない場合は末尾に追加
        echo "$DEPLOY_INFO" >> "$README_FILE"
        log_info "README.md の末尾にプロビジョニング情報を追記しました"
    fi
else
    log_warn "README.md が見つかりません: $README_FILE"
fi

# =============================================================================
# 作成リソース案内
# =============================================================================
log_info ""
log_info "【作成されたリソース】"
log_info "  - VPC: ${ENV}用ネットワーク（パブリック・プライベートサブネット）"
log_info "  - Cognito: ユーザー認証（Domain: ${COGNITO_DOMAIN}）"
log_info "  - RDS: PostgreSQL データベース"
log_info "  - ECS Fargate: コンテナ実行環境"
log_info "  - ALB: Application Load Balancer"
log_info "  - CloudFront: CDN（HTTPS）"
log_info "  - WAF: Web Application Firewall"
log_info "  - Secrets Manager: 認証情報管理"
log_info ""
log_info "============================================================"
log_info "  プロビジョニングが完了しました！"
log_info "============================================================"
