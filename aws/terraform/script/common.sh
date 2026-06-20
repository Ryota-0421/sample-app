#!/bin/bash

# =============================================================================
# 共通関数・設定（Terraform版）
# =============================================================================

# 色付きログ
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# print_* 関数（setup.sh, aws-login.sh用）
print_info() {
  printf "\033[34m%s\033[0m\n" "$1"
}

print_success() {
  printf "\033[32m✓ %s\033[0m\n" "$1"
}

print_error() {
  printf "\033[31m✗ %s\033[0m\n" "$1"
}

print_warning() {
  printf "\033[33m⚠ %s\033[0m\n" "$1"
}

# =============================================================================
# 環境変数の読み込み
# =============================================================================
load_env() {
    local TF_DIR="$1"
    local TF_ENV_FILE="$TF_DIR/.env"

    if [ -f "$TF_ENV_FILE" ]; then
        log_info ".env ファイルを読み込み中..."
        while IFS='=' read -r key value; do
            # コメントと空行をスキップ
            [[ "$key" =~ ^#.*$ ]] && continue
            [[ -z "$key" ]] && continue
            # 値の前後の空白を削除
            value=$(echo "$value" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')
            # AWS・Terraform 関連の変数を読み込み
            case "$key" in
                AWS_PROFILE|AWS_REGION|AWS_ACCOUNT_ID|TF_APP_NAME|TF_PROJECT_NAME|TF_STATE_BUCKET|TF_LOCK_TABLE)
                    # 環境変数が未設定の場合のみ .env から読み込む
                    if [ -z "${!key}" ]; then
                        export "$key=$value"
                        log_info "  $key=$value (.env から読み込み)"
                    fi
                    ;;
            esac
        done < "$TF_ENV_FILE"
    else
        log_warn ".env ファイルが見つかりません。'./script/setup.sh' を先に実行してください。"
        return 1
    fi
}

# =============================================================================
# AWSプロファイル選択（対話的）
# =============================================================================
select_aws_profile() {
    local AWS_PROFILES=$(aws configure list-profiles 2>/dev/null | sort)
    local PROFILE_COUNT=$(echo "$AWS_PROFILES" | grep -c . || echo "0")
    local SELECTED_PROFILE=${AWS_PROFILE:-default}

    if [ "$PROFILE_COUNT" -ge 1 ]; then
        echo "  利用可能なプロファイル:"
        echo ""

        # SSO追加オプションを表示
        printf "    %2d) %-30s\n" "0" "新しいSSOプロファイルを追加"
        echo ""

        print_info "アカウント情報を取得中..."

        # 一時ファイルでプロファイル情報を並列取得
        local TEMP_DIR=$(mktemp -d)
        local AWS_CONFIG_FILE="${HOME}/.aws/config"

        # 並列でアカウントIDを取得
        local i=1
        while IFS= read -r profile; do
            local idx=$i
            local prof=$profile
            local tmpdir=$TEMP_DIR
            local cfgfile=$AWS_CONFIG_FILE
            (
                set +e
                local ACCOUNT=$(aws sts get-caller-identity --profile "$prof" --query Account --output text 2>/dev/null)
                if [ -z "$ACCOUNT" ] || [ "$ACCOUNT" = "None" ]; then
                    if [ -f "$cfgfile" ]; then
                        ACCOUNT=$(awk -v profile="$prof" '
                            /^\[profile / { current = substr($0, 10, length($0)-10) }
                            /^\[default\]/ { current = "default" }
                            current == profile && /sso_account_id/ { gsub(/.*= */, ""); print; exit }
                        ' "$cfgfile")
                    fi
                fi
                [ -z "$ACCOUNT" ] && ACCOUNT="取得失敗"
                echo "$idx|$prof|$ACCOUNT" > "$tmpdir/$idx.txt"
            ) &
            i=$((i + 1))
        done <<< "$AWS_PROFILES"

        wait

        # 結果を順番に表示
        for num in $(seq 1 $((i - 1))); do
            if [ -f "$TEMP_DIR/$num.txt" ]; then
                IFS='|' read -r n profile account < "$TEMP_DIR/$num.txt"
                if [ "$profile" = "$SELECTED_PROFILE" ]; then
                    printf "    %2d) %-30s [%s] ← 現在選択中\n" "$num" "$profile" "$account"
                else
                    printf "    %2d) %-30s [%s]\n" "$num" "$profile" "$account"
                fi
            fi
        done

        rm -rf "$TEMP_DIR"
        echo ""

        printf "使用するプロファイルの番号を入力してください [現在: $SELECTED_PROFILE]: "
        read -r PROFILE_CHOICE

        # 0が選択された場合、新しいSSOプロファイルを追加
        if [ "$PROFILE_CHOICE" = "0" ]; then
            add_sso_profile
            # 再帰的に再度プロファイル選択を呼び出す
            echo ""
            echo "========================================="
            echo ""
            select_aws_profile
            return $?
        elif [ -n "$PROFILE_CHOICE" ]; then
            SELECTED_PROFILE=$(echo "$AWS_PROFILES" | sed -n "${PROFILE_CHOICE}p" | tr -d '\n\r')
            if [ -z "$SELECTED_PROFILE" ]; then
                print_error "無効な選択です"
                return 1
            fi
        fi

        export AWS_PROFILE="$SELECTED_PROFILE"
        print_success "プロファイル: $SELECTED_PROFILE"
    elif [ "$PROFILE_COUNT" -eq 0 ]; then
        print_info "プロファイルが見つかりません"
        echo ""
        printf "新しいSSOプロファイルを追加しますか？ (y/N): "
        read -r ADD_SSO
        if [[ "$ADD_SSO" =~ ^[Yy]$ ]]; then
            add_sso_profile
            # 再帰的に再度プロファイル選択を呼び出す
            echo ""
            echo "========================================="
            echo ""
            select_aws_profile
            return $?
        else
            print_info "プロファイル: default"
        fi
    fi
}

# =============================================================================
# SSOプロファイル追加
# =============================================================================
add_sso_profile() {
    echo ""
    echo "========================================="
    echo "   新しいSSOプロファイルの追加"
    echo "========================================="
    echo ""

    # プロファイル名の入力
    printf "プロファイル名を入力してください: "
    read -r NEW_PROFILE_NAME
    if [ -z "$NEW_PROFILE_NAME" ]; then
        print_error "プロファイル名が入力されていません"
        return 1
    fi

    # 既存のプロファイル名と重複チェック
    local EXISTING_PROFILES=$(aws configure list-profiles 2>/dev/null)
    if echo "$EXISTING_PROFILES" | grep -q "^${NEW_PROFILE_NAME}$"; then
        print_error "プロファイル '$NEW_PROFILE_NAME' は既に存在します"
        return 1
    fi

    # SSO start URLの入力
    printf "SSO start URL を入力してください [https://if-tech.awsapps.com/start]: "
    read -r SSO_START_URL
    SSO_START_URL=${SSO_START_URL:-https://if-tech.awsapps.com/start}

    # SSO regionの入力
    printf "SSO region を入力してください [ap-northeast-1]: "
    read -r SSO_REGION
    SSO_REGION=${SSO_REGION:-ap-northeast-1}

    # SSO account IDの入力（オプション）
    printf "SSO account ID を入力してください (スキップする場合はEnter): "
    read -r SSO_ACCOUNT_ID

    # SSO role nameの入力
    printf "SSO role name を入力してください [AdministratorAccess]: "
    read -r SSO_ROLE_NAME
    SSO_ROLE_NAME=${SSO_ROLE_NAME:-AdministratorAccess}

    # Default regionの入力
    printf "Default region を入力してください [ap-northeast-1]: "
    read -r DEFAULT_REGION
    DEFAULT_REGION=${DEFAULT_REGION:-ap-northeast-1}

    # Default output formatの入力
    printf "Default output format を入力してください [json]: "
    read -r DEFAULT_OUTPUT
    DEFAULT_OUTPUT=${DEFAULT_OUTPUT:-json}

    echo ""
    print_info "以下の設定でSSOプロファイルを作成します:"
    echo "  プロファイル名: $NEW_PROFILE_NAME"
    echo "  SSO start URL:  $SSO_START_URL"
    echo "  SSO region:     $SSO_REGION"
    [ -n "$SSO_ACCOUNT_ID" ] && echo "  SSO account ID: $SSO_ACCOUNT_ID"
    echo "  SSO role name:  $SSO_ROLE_NAME"
    echo "  Default region: $DEFAULT_REGION"
    echo "  Default output: $DEFAULT_OUTPUT"
    echo ""

    printf "この設定で作成しますか？ (y/N): "
    read -r CONFIRM
    if [[ ! "$CONFIRM" =~ ^[Yy]$ ]]; then
        print_warning "キャンセルされました"
        return 1
    fi

    echo ""
    print_info "SSOプロファイルを作成中..."

    # AWS configファイルに直接書き込む
    local AWS_CONFIG_FILE="${HOME}/.aws/config"
    mkdir -p "${HOME}/.aws"

    # プロファイル設定を追加
    {
        echo ""
        echo "[profile ${NEW_PROFILE_NAME}]"
        echo "sso_start_url = ${SSO_START_URL}"
        echo "sso_region = ${SSO_REGION}"
        [ -n "$SSO_ACCOUNT_ID" ] && echo "sso_account_id = ${SSO_ACCOUNT_ID}"
        echo "sso_role_name = ${SSO_ROLE_NAME}"
        echo "region = ${DEFAULT_REGION}"
        echo "output = ${DEFAULT_OUTPUT}"
    } >> "$AWS_CONFIG_FILE"

    print_success "SSOプロファイル '$NEW_PROFILE_NAME' を作成しました"

    # SSOログインを実行
    echo ""
    print_info "SSOログインを実行します..."
    echo ""

    if aws sso login --profile "$NEW_PROFILE_NAME"; then
        echo ""
        print_success "SSOログインが完了しました"
        export AWS_PROFILE="$NEW_PROFILE_NAME"
    else
        echo ""
        print_error "SSOログインに失敗しました"
        print_warning "後で 'aws sso login --profile $NEW_PROFILE_NAME' を実行してください"
    fi
}

# =============================================================================
# AWS認証確認とSSOログイン
# =============================================================================
verify_aws_auth() {
    local SELECTED_PROFILE=${AWS_PROFILE:-default}
    local AWS_CONFIG_FILE="${HOME}/.aws/config"
    local IS_SSO_PROFILE=false

    if [ -f "$AWS_CONFIG_FILE" ]; then
        local SSO_SETTING=$(awk -v profile="$SELECTED_PROFILE" '
            /^\[profile / { current = substr($0, 10, length($0)-10) }
            /^\[default\]/ { current = "default" }
            current == profile && /sso_start_url|sso_session/ { print "found"; exit }
        ' "$AWS_CONFIG_FILE")
        [ -n "$SSO_SETTING" ] && IS_SSO_PROFILE=true
    fi

    # 認証情報を取得
    if ! AWS_IDENTITY=$(aws sts get-caller-identity 2>&1); then
        print_warning "AWS 認証情報が無効または期限切れです (プロファイル: $SELECTED_PROFILE)"
        echo ""

        if [ "$IS_SSO_PROFILE" = "true" ]; then
            print_info "SSO プロファイルを検出しました。ログインを試みます..."
            echo ""

            if aws sso login --profile "$SELECTED_PROFILE"; then
                echo ""
                print_success "SSO ログインが完了しました"
                echo ""

                if ! AWS_IDENTITY=$(aws sts get-caller-identity 2>&1); then
                    print_error "SSO ログイン後も認証情報を取得できませんでした"
                    return 1
                fi
            else
                print_error "SSO ログインに失敗しました"
                return 1
            fi
        else
            print_error "AWS 認証情報が無効です (プロファイル: $SELECTED_PROFILE)"
            echo ""
            echo "以下のいずれかの方法で認証情報を設定してください:"
            echo ""
            echo "1. AWS CLI で設定:"
            echo "   aws configure --profile $SELECTED_PROFILE"
            echo ""
            echo "2. 環境変数で設定:"
            echo "   export AWS_ACCESS_KEY_ID=<アクセスキー>"
            echo "   export AWS_SECRET_ACCESS_KEY=<シークレットキー>"
            echo ""
            echo "3. AWS SSO でログイン:"
            echo "   aws sso login --profile $SELECTED_PROFILE"
            return 1
        fi
    fi

    # アカウント情報を抽出
    AWS_ACCOUNT_ID=$(echo "$AWS_IDENTITY" | grep -E "^Account:" | awk '{print $2}' | tr -d "'" | tr -d '"')
    AWS_USER_ARN=$(echo "$AWS_IDENTITY" | grep -E "^Arn:" | awk '{print $2}')

    if [ -z "$AWS_ACCOUNT_ID" ]; then
        AWS_ACCOUNT_ID=$(echo "$AWS_IDENTITY" | grep -oE '"Account": "[0-9]+"' | grep -oE '[0-9]+')
        AWS_USER_ARN=$(echo "$AWS_IDENTITY" | grep -oE '"Arn": "[^"]+"' | sed 's/"Arn": "//' | sed 's/"$//')
    fi

    if [ -z "$AWS_ACCOUNT_ID" ]; then
        print_error "アカウント ID を取得できませんでした"
        echo "AWS CLI の出力:"
        echo "$AWS_IDENTITY"
        return 1
    fi

    echo "  アカウント ID: $AWS_ACCOUNT_ID"
    echo "  ユーザー ARN:  $AWS_USER_ARN"
    echo ""

    export AWS_ACCOUNT_ID AWS_USER_ARN
    return 0
}

# =============================================================================
# AWS認証設定
# =============================================================================
setup_aws_auth() {
    # 使用するプロファイル（環境変数または .env から）
    local AWS_PROFILE_NAME=${AWS_PROFILE:-}

    # プロファイルが指定されている場合
    if [ -n "$AWS_PROFILE_NAME" ]; then
        export AWS_PROFILE="$AWS_PROFILE_NAME"
        log_info "プロファイル: $AWS_PROFILE_NAME"
    fi

    # SSO プロファイルかどうかを確認
    local AWS_CONFIG_FILE="${HOME}/.aws/config"
    local IS_SSO_PROFILE=false

    if [ -n "$AWS_PROFILE" ] && [ -f "$AWS_CONFIG_FILE" ]; then
        local SSO_SETTING=$(awk -v profile="$AWS_PROFILE" '
            /^\[profile / { current = substr($0, 10, length($0)-10) }
            /^\[default\]/ { current = "default" }
            current == profile && /sso_start_url|sso_session/ { print "found"; exit }
        ' "$AWS_CONFIG_FILE")
        [ -n "$SSO_SETTING" ] && IS_SSO_PROFILE=true
    fi

    # SSO プロファイルの場合、認証情報を環境変数に展開
    if [ "$IS_SSO_PROFILE" = "true" ]; then
        log_info "SSO プロファイルを検出しました。認証情報を展開中..."

        # SSO ログインが必要か確認
        if ! aws sts get-caller-identity > /dev/null 2>&1; then
            log_warn "SSO セッションが期限切れです。ログインを実行します..."
            aws sso login --profile "$AWS_PROFILE"
        fi

        # 認証情報を環境変数に展開
        eval "$(aws configure export-credentials --profile "$AWS_PROFILE" --format env)"
        log_info "SSO 認証情報を環境変数に展開しました"
    fi

    # AWS認証確認
    if ! aws sts get-caller-identity > /dev/null 2>&1; then
        log_error "AWS認証が設定されていません。aws configure を実行してください。"
        return 1
    fi

    ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
    REGION=${AWS_DEFAULT_REGION:-ap-northeast-1}

    export ACCOUNT_ID REGION
}

# =============================================================================
# 環境検証
# =============================================================================
validate_env() {
    local ENV="$1"
    if [[ "$ENV" != "dev" && "$ENV" != "prod" ]]; then
        log_error "無効な環境です。'dev' または 'prod' を指定してください。"
        return 1
    fi
}

# =============================================================================
# Terraform存在確認
# =============================================================================
ensure_terraform() {
    if ! command -v terraform &> /dev/null; then
        log_error "terraform コマンドが見つかりません。"
        echo ""
        echo "インストール方法:"
        echo "  macOS:  brew install terraform"
        echo "  その他: https://developer.hashicorp.com/terraform/install"
        exit 1
    fi
    log_info "Terraform: $(terraform version -json 2>/dev/null | grep -o '"terraform_version":"[^"]*"' | cut -d'"' -f4 || terraform version | head -1)"
}
