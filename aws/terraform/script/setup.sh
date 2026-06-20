#!/bin/bash
# Terraform初期セットアップ
# S3バケット + DynamoDBテーブル作成（state管理用）

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TF_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

source "$SCRIPT_DIR/common.sh"

# ヘッダー表示
echo ""
echo "========================================="
echo "   Terraform 初期セットアップ"
echo "========================================="
echo ""

# 前提条件チェック
ensure_terraform

# AWS プロファイル選択
print_info "AWS プロファイルを選択..."
select_aws_profile

# AWS認証確認
print_info "AWS 認証情報を確認中..."
verify_aws_auth || exit 1

# 設定値の入力
printf "アプリケーション名を入力してください [MyApp]: "
read -r APP_NAME
APP_NAME=${APP_NAME:-MyApp}

printf "プロジェクト名を入力してください [my-project]: "
read -r PROJECT_NAME
PROJECT_NAME=${PROJECT_NAME:-my-project}

REGION=${AWS_REGION:-ap-northeast-1}

# S3バケット名（state管理用）
BUCKET_NAME=$(echo "${APP_NAME}-terraform-state-${AWS_ACCOUNT_ID}" | tr '[:upper:]' '[:lower:]')
DYNAMODB_TABLE="${APP_NAME}-terraform-lock"

# S3バケット作成
print_info "S3バケットを作成中: $BUCKET_NAME"
if aws s3api head-bucket --bucket "$BUCKET_NAME" 2>/dev/null; then
    print_info "S3バケットは既に存在します: $BUCKET_NAME"
else
    if [ "$REGION" = "us-east-1" ]; then
        aws s3api create-bucket --bucket "$BUCKET_NAME"
    else
        aws s3api create-bucket --bucket "$BUCKET_NAME" --create-bucket-configuration LocationConstraint="$REGION"
    fi
    aws s3api put-bucket-versioning --bucket "$BUCKET_NAME" --versioning-configuration Status=Enabled
    aws s3api put-bucket-encryption --bucket "$BUCKET_NAME" --server-side-encryption-configuration '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"}}]}'
    aws s3api put-public-access-block --bucket "$BUCKET_NAME" --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
    print_success "S3バケットを作成しました: $BUCKET_NAME"
fi

# DynamoDBテーブル作成（state lock用）
print_info "DynamoDBテーブルを作成中: $DYNAMODB_TABLE"
if aws dynamodb describe-table --table-name "$DYNAMODB_TABLE" --region "$REGION" > /dev/null 2>&1; then
    print_info "DynamoDBテーブルは既に存在します: $DYNAMODB_TABLE"
else
    aws dynamodb create-table \
        --table-name "$DYNAMODB_TABLE" \
        --attribute-definitions AttributeName=LockID,AttributeType=S \
        --key-schema AttributeName=LockID,KeyType=HASH \
        --billing-mode PAY_PER_REQUEST \
        --region "$REGION"
    print_success "DynamoDBテーブルを作成しました: $DYNAMODB_TABLE"
fi

# .env ファイルの作成
ENV_FILE="$TF_DIR/.env"
cat > "$ENV_FILE" << EOF
# Terraform 設定（setup.sh により自動生成）
AWS_PROFILE=${AWS_PROFILE:-default}
AWS_REGION=${REGION}
AWS_ACCOUNT_ID=${AWS_ACCOUNT_ID}
TF_APP_NAME=${APP_NAME}
TF_PROJECT_NAME=${PROJECT_NAME}
TF_STATE_BUCKET=${BUCKET_NAME}
TF_LOCK_TABLE=${DYNAMODB_TABLE}
EOF

# tfvars のアプリ名・プロジェクト名を更新
for ENV_NAME in dev prod; do
    TFVARS_FILE="$TF_DIR/envs/${ENV_NAME}.tfvars"
    if [ -f "$TFVARS_FILE" ]; then
        sed -i.bak "s/^app_name.*=.*/app_name     = \"${APP_NAME}\"/" "$TFVARS_FILE"
        sed -i.bak "s/^project_name.*=.*/project_name = \"${PROJECT_NAME}\"/" "$TFVARS_FILE"
        rm -f "${TFVARS_FILE}.bak"
        print_success "更新: $TFVARS_FILE"
    fi
done

# 完了メッセージ
echo ""
echo "========================================="
echo "   セットアップ完了"
echo "========================================="
echo ""
echo "設定情報:"
echo "  アプリケーション名: $APP_NAME"
echo "  プロジェクト名: $PROJECT_NAME"
echo "  S3バケット: $BUCKET_NAME"
echo "  DynamoDBテーブル: $DYNAMODB_TABLE"
echo "  リージョン: $REGION"
echo ""
echo "次のステップ:"
echo "  1. terraform init の実行:"
echo "     cd aws/terraform && ./script/deploy.sh dev"
echo ""
