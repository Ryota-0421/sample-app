#!/bin/bash
# アプリケーションデプロイスクリプト（Docker ビルド + ECS 更新）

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

log_info "デプロイ情報:"
log_info "  環境: $ENV"
log_info "  アカウント: $ACCOUNT_ID"
log_info "  リージョン: $REGION"
log_info "  App名: $APP_NAME"

# Docker ビルド + ECR プッシュ
log_info "Docker イメージをビルド中..."
source "$SCRIPT_DIR/build-and-push.sh" "$ENV"

# ECS サービス更新
CLUSTER="${PREFIX}-cluster"
SERVICE="${PREFIX}-service"

# ECS サービスの存在確認
if ! aws ecs describe-services --cluster "$CLUSTER" --services "$SERVICE" --region "$REGION" \
    --query 'services[?status==`ACTIVE`].serviceName' --output text 2>/dev/null | grep -q "$SERVICE"; then
    log_error "ECS サービスが見つかりません: $SERVICE (クラスター: $CLUSTER)"
    log_error "先に 'bun run tf:provision:${ENV}' を実行してインフラを構築してください。"
    exit 1
fi

log_info "ECS サービスを更新中..."
log_info "  クラスター: $CLUSTER"
log_info "  サービス: $SERVICE"

aws ecs update-service \
    --cluster "$CLUSTER" \
    --service "$SERVICE" \
    --force-new-deployment \
    --region "$REGION" > /dev/null

log_info "ECS サービスの更新を開始しました"

# デプロイ完了待ち
log_info "デプロイの完了を待機中..."
aws ecs wait services-stable \
    --cluster "$CLUSTER" \
    --services "$SERVICE" \
    --region "$REGION" 2>/dev/null || log_warn "待機がタイムアウトしました。手動で確認してください。"

# ヘルスチェック
ALB_NAME="${PREFIX}-alb"
ALB_DNS=$(aws elbv2 describe-load-balancers --names "$ALB_NAME" \
    --query 'LoadBalancers[0].DNSName' --output text --region "$REGION" 2>/dev/null || echo "")

if [ -n "$ALB_DNS" ] && [ "$ALB_DNS" != "None" ]; then
    ALB_URL="http://${ALB_DNS}"
    log_info "ヘルスチェック中..."
    for i in {1..30}; do
        if curl -sf "${ALB_URL}/api/health" > /dev/null 2>&1; then
            log_info "アプリケーションが正常に起動しました！"
            break
        fi
        if [[ $i -eq 30 ]]; then
            log_warn "ヘルスチェックがタイムアウトしました。手動で確認してください。"
        else
            sleep 10
        fi
    done
fi

log_info ""
log_info "============================================================"
log_info "  デプロイが完了しました！"
log_info "============================================================"
