#!/bin/bash
# Terraform リソース削除スクリプト

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TF_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

source "$SCRIPT_DIR/common.sh"

ENV=${1:-dev}
FORCE_PROD=false

# Parse arguments
for arg in "$@"; do
  case $arg in
    --force-prod)
      FORCE_PROD=true
      shift
      ;;
  esac
done

validate_env "$ENV" || exit 1

load_env "$TF_DIR" || exit 1
setup_aws_auth || exit 1
ensure_terraform

APP_NAME=${TF_APP_NAME:-MyApp}
BUCKET_NAME=${TF_STATE_BUCKET}

log_warn "環境 $ENV のリソースを削除します"
log_warn "以下のリソースが削除されます:"
log_warn "  - VPC、サブネット"
log_warn "  - ECS クラスタ、サービス"
log_warn "  - RDS インスタンス"
log_warn "  - ALB"
log_warn "  - CloudFront"
log_warn "  - Cognito User Pool"
log_warn "  - ECR リポジトリ"
log_warn "  - Secrets Manager シークレット"

if [[ "$ENV" == "prod" ]]; then
    if [[ "$FORCE_PROD" != "true" ]]; then
        log_error "本番環境の削除はデフォルトでブロックされています。"
        log_error "本当に削除する場合は --force-prod フラグを付けて実行してください:"
        log_error "  ./destroy.sh prod --force-prod"
        exit 1
    fi

    log_error "========================================="
    log_error "  警告: 本番環境のインフラを削除します！"
    log_error "========================================="
    log_error ""
    log_error "この操作は取り消せません。"
    log_error "データベース、ユーザーデータ、すべてのリソースが削除されます。"
    log_error ""

    # 環境名 + 日付の入力を要求
    EXPECTED="delete-prod-$(date +%Y%m%d)"
    read -p "続行するには '$EXPECTED' と入力してください: " -r
    if [[ "$REPLY" != "$EXPECTED" ]]; then
        log_info "削除をキャンセルしました。"
        exit 0
    fi

    # 二重確認
    read -p "最終確認: 本当に本番環境を削除しますか? (yes/no): " -r
    if [[ ! $REPLY =~ ^[Yy][Ee][Ss]$ ]]; then
        log_info "削除をキャンセルしました。"
        exit 0
    fi
else
    read -p "続行しますか? (yes/no): " -r
    if [[ ! $REPLY =~ ^[Yy][Ee][Ss]$ ]]; then
        log_info "削除をキャンセルしました。"
        exit 0
    fi
fi

cd "$TF_DIR"

# Terraform init
terraform init \
    -backend-config="bucket=${BUCKET_NAME}" \
    -backend-config="key=${ENV}/terraform.tfstate" \
    -backend-config="region=${REGION}" \
    -reconfigure

# Show resources to be destroyed
log_info "削除対象のリソースを確認中..."
terraform plan -destroy -var-file="envs/${ENV}.tfvars" -var="docker_image_uri=destroying" -out=destroy.tfplan

log_warn "上記のリソースが削除されます。"
read -p "削除を実行しますか? (yes/no): " -r
if [[ ! $REPLY =~ ^[Yy][Ee][Ss]$ ]]; then
    log_info "削除をキャンセルしました。"
    rm -f destroy.tfplan
    exit 0
fi

# Terraform destroy
log_info "リソースを削除中..."
terraform apply destroy.tfplan
rm -f destroy.tfplan

log_info "環境 $ENV のリソースを削除しました"
