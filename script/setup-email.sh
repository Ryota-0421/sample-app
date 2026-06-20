#!/bin/bash

# =============================================================================
# Resend メール設定セットアップスクリプト
# =============================================================================
#
# 概要:
#   Resend を使ったメール送信機能のセットアップを対話形式で行います。
#   APIキー設定からカスタムドメイン認証、Vercel環境変数設定まで一括で対応します。
#
# 機能:
#   【チーム選択・作成】（オプション）
#   - 新しいResendチームの作成（ブラウザ連携）
#   - 既存チームへの切り替え
#   - デフォルトチームの使用
#
#   【基本設定】
#   - Resend APIキーの入力・更新（既存値のマスク表示対応）
#   - 送信元メールアドレスの設定（テスト用: onboarding@resend.dev）
#   - 送信元名（From Name）の設定
#
#   【ドメイン設定】
#   - 送信元メールアドレスからドメインを自動検出
#   - Resend登録済みドメインの確認
#   - 新規ドメインの登録（Resend API経由）
#   - DNSレコード情報の表示（TXT, MX, DKIM等）
#
#   【DNS設定サポート】
#   - Cloudflare DNS自動設定（Resendダッシュボード連携）
#   - 他DNSプロバイダー向け手動設定ガイド
#     （AWS Route 53, Google Cloud DNS, お名前.com, さくら, ムームー）
#   - DNSレコードのコピペ用フォーマット表示
#
#   【ドメイン認証】
#   - 認証状況のリアルタイム確認
#   - 認証完了までの自動ポーリング（最大5分、10秒間隔）
#   - タイムアウト時の再実行案内
#
#   【環境変数設定】
#   - .env への開発用設定書き込み
#   - .env.example へのサンプル値書き込み
#
#   【Vercel環境変数設定】（オプション）
#   - Vercel CLIログイン確認
#   - チーム一覧表示と選択
#   - プロジェクト一覧表示と選択（リンク済みプロジェクト優先）
#   - 環境選択（Production / Preview / Development / すべて）
#   - RESEND_API_KEY, RESEND_FROM_EMAIL, RESEND_FROM_NAME の一括設定
#
#   【Supabase SMTP 設定】（オプション）
#   - Supabase CLI のインストール確認
#   - Supabase ログイン確認・アクセストークン取得
#   - 開発用プロジェクト自動検出（.env の SUPABASE_URL から）
#   - プロジェクト選択オプション:
#     - 開発環境のみ
#     - 本番環境のみ（一覧から選択）
#     - 開発環境 + 本番環境（両方）
#     - 一覧から選択（複数選択可能）
#   - Supabase Management API による SMTP 設定の自動投入
#     （smtp_host, smtp_port, smtp_user, smtp_pass, smtp_sender_name, smtp_admin_email）
#   - 設定確認用ダッシュボードURL: /auth/smtp
#
#   【Supabase Auth メールテンプレート設定】
#   - テンプレートファイルの案内（docs/spec/templates/email/）
#   - Supabaseダッシュボードへの自動遷移
#   - サインアップ確認、マジックリンク、メール変更、パスワードリセット
#
#   【テストメール送信】（オプション）
#   - Resend APIを使ったテストメール送信
#   - HTML形式のテストメール（送信日時、送信元情報を含む）
#   - 送信結果の確認（メールID表示）
#
# 前提条件:
#   - Resend アカウント: https://resend.com/
#   - Resend APIキー: https://resend.com/api-keys
#   - Vercel CLI（Vercel環境変数設定時のみ必要）
#   - Supabase プロジェクト（Auth テンプレート設定時のみ必要）
#
# 使い方:
#   bun run setup:email
#
# 関連ファイル:
#   - docs/development/email-guide.md     - メール設定ガイド
#   - docs/spec/templates/email/               - Supabase Auth メールテンプレート
#   - .env                                - 環境変数（ローカル開発用）
#   - .env.example                        - 環境変数サンプル
#
# 環境変数:
#   RESEND_API_KEY      - Resend APIキー
#   RESEND_FROM_EMAIL   - 送信元メールアドレス
#   RESEND_FROM_NAME    - 送信元名（表示名）
#
# =============================================================================

set -e

# スクリプトのディレクトリを取得
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

# 色付き出力関数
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
# 環境変数更新関数
# =============================================================================

# .envファイルの変数を更新または追加
update_env_file() {
  local file=$1
  local key=$2
  local value=$3

  if [ ! -f "$file" ]; then
    touch "$file"
  fi

  # 既存の行を削除して新しい値を追加
  if grep -q "^${key}=" "$file"; then
    # macOS と Linux 両対応
    if [[ "$OSTYPE" == "darwin"* ]]; then
      sed -i '' "s|^${key}=.*|${key}=${value}|" "$file"
    else
      sed -i "s|^${key}=.*|${key}=${value}|" "$file"
    fi
  else
    echo "${key}=${value}" >> "$file"
  fi
}

# =============================================================================
# ヘッダー表示
# =============================================================================
clear
echo "========================================="
echo "   Resend メール設定セットアップ"
echo "========================================="
echo ""
print_info "このスクリプトは Resend のメール送信設定を行います。"
echo ""

# =============================================================================
# 0. チーム選択・作成（オプション）
# =============================================================================

echo "----------------------------------------"
echo "0. Resend チーム選択（オプション）"
echo "----------------------------------------"
echo ""
print_info "複数のプロジェクトを管理する場合、チームを分けることができます。"
print_info "チームごとに独自のAPIキー、ドメイン、請求が設定されます。"
echo ""
echo "  1) 新しいチームを作成"
echo "  2) 既存のチームを選択"
echo "  3) スキップ（デフォルトチームを使用）"
echo ""
printf "選択してください [3]: "
read TEAM_ACTION
TEAM_ACTION=${TEAM_ACTION:-3}

if [ "$TEAM_ACTION" = "1" ]; then
  echo ""
  print_info "ブラウザでResendダッシュボードを開きます。"
  print_info "新しいチームを作成してください："
  echo ""
  echo "  1. 左上のチーム名をクリック"
  echo "  2. [Create Team] をクリック"
  echo "  3. チーム名を入力"
  echo "  4. プランを選択"
  echo "  5. 作成完了後、このチームのAPIキーをコピー"
  echo ""

  # ブラウザで開く
  if [[ "$OSTYPE" == "darwin"* ]]; then
    open "https://resend.com/settings/team"
  elif command -v xdg-open &> /dev/null; then
    xdg-open "https://resend.com/settings/team"
  fi

  print_warning "チーム作成が完了したら、Enterキーを押してください..."
  read -r

elif [ "$TEAM_ACTION" = "2" ]; then
  echo ""
  print_info "ブラウザでResendダッシュボードを開きます。"
  print_info "使用するチームに切り替えてください："
  echo ""
  echo "  1. 左上のチーム名をクリック"
  echo "  2. 使用するチームを選択"
  echo "  3. このチームのAPIキーをコピー"
  echo ""

  # ブラウザで開く
  if [[ "$OSTYPE" == "darwin"* ]]; then
    open "https://resend.com/api-keys"
  elif command -v xdg-open &> /dev/null; then
    xdg-open "https://resend.com/api-keys"
  fi

  print_warning "チーム選択が完了したら、Enterキーを押してください..."
  read -r
fi

echo ""
print_info "事前に Resend アカウントを作成し、APIキーを取得してください。"
print_info "https://resend.com/api-keys"
echo ""

# =============================================================================
# 現在の設定を確認
# =============================================================================

ENV_FILE="$PROJECT_DIR/.env"
ENV_EXAMPLE_FILE="$PROJECT_DIR/.env.example"

CURRENT_API_KEY=""
CURRENT_FROM_EMAIL=""

if [ -f "$ENV_FILE" ]; then
  CURRENT_API_KEY=$(grep "^RESEND_API_KEY=" "$ENV_FILE" 2>/dev/null | cut -d'=' -f2- | tr -d '"')
  CURRENT_FROM_EMAIL=$(grep "^RESEND_FROM_EMAIL=" "$ENV_FILE" 2>/dev/null | cut -d'=' -f2- | tr -d '"')
fi

# =============================================================================
# 1. Resend APIキー
# =============================================================================

echo "----------------------------------------"
echo "1. Resend APIキー"
echo "----------------------------------------"

if [ -n "$CURRENT_API_KEY" ] && [ "$CURRENT_API_KEY" != "" ]; then
  # マスク表示（最初の8文字のみ表示）
  MASKED_KEY="${CURRENT_API_KEY:0:8}..."
  print_info "現在の設定: $MASKED_KEY"
  printf "新しいAPIキーを入力（変更しない場合はEnter）: "
else
  print_warning "APIキーが設定されていません"
  printf "Resend APIキーを入力: "
fi

read INPUT_API_KEY
if [ -n "$INPUT_API_KEY" ]; then
  RESEND_API_KEY="$INPUT_API_KEY"
else
  RESEND_API_KEY="$CURRENT_API_KEY"
fi

# =============================================================================
# 2. 送信元メールアドレス
# =============================================================================

echo ""
echo "----------------------------------------"
echo "2. 送信元メールアドレス"
echo "----------------------------------------"

if [ -n "$CURRENT_FROM_EMAIL" ] && [ "$CURRENT_FROM_EMAIL" != "" ]; then
  print_info "現在の設定: $CURRENT_FROM_EMAIL"
  printf "新しいメールアドレスを入力（変更しない場合はEnter）: "
else
  print_info "テスト用: onboarding@resend.dev（ドメイン認証不要）"
  printf "送信元メールアドレスを入力 [onboarding@resend.dev]: "
fi

read INPUT_FROM_EMAIL
if [ -n "$INPUT_FROM_EMAIL" ]; then
  RESEND_FROM_EMAIL="$INPUT_FROM_EMAIL"
elif [ -n "$CURRENT_FROM_EMAIL" ]; then
  RESEND_FROM_EMAIL="$CURRENT_FROM_EMAIL"
else
  RESEND_FROM_EMAIL="onboarding@resend.dev"
fi

# =============================================================================
# 3. 送信元名
# =============================================================================

echo ""
echo "----------------------------------------"
echo "3. 送信元名（From Name）"
echo "----------------------------------------"

CURRENT_FROM_NAME=""
if [ -f "$ENV_FILE" ]; then
  CURRENT_FROM_NAME=$(grep "^RESEND_FROM_NAME=" "$ENV_FILE" 2>/dev/null | cut -d'=' -f2- | tr -d '"')
fi

if [ -n "$CURRENT_FROM_NAME" ]; then
  print_info "現在の設定: $CURRENT_FROM_NAME"
  printf "新しい名前を入力（変更しない場合はEnter）: "
else
  printf "送信元名を入力 [Your App]: "
fi

read INPUT_FROM_NAME
if [ -n "$INPUT_FROM_NAME" ]; then
  RESEND_FROM_NAME="$INPUT_FROM_NAME"
elif [ -n "$CURRENT_FROM_NAME" ]; then
  RESEND_FROM_NAME="$CURRENT_FROM_NAME"
else
  RESEND_FROM_NAME="Your App"
fi

# =============================================================================
# 4. ドメイン設定（自動検出）
# =============================================================================

echo ""
echo "----------------------------------------"
echo "4. ドメイン設定"
echo "----------------------------------------"

DOMAIN_SETUP="n"
DOMAIN_ACTION=""
DOMAIN_NAME=""
DOMAIN_ID=""
DOMAIN_RESPONSE=""

# 送信元メールアドレスからドメインを抽出
if [ -n "$RESEND_FROM_EMAIL" ] && [ "$RESEND_FROM_EMAIL" != "onboarding@resend.dev" ]; then
  EXTRACTED_DOMAIN=$(echo "$RESEND_FROM_EMAIL" | cut -d'@' -f2)

  if [ -n "$EXTRACTED_DOMAIN" ] && [ -n "$RESEND_API_KEY" ]; then
    print_info "送信元メールアドレスのドメインを確認中: $EXTRACTED_DOMAIN"

    # Resendに登録されているか確認
    DOMAINS_LIST=$(curl -s "https://api.resend.com/domains" \
      -H "Authorization: Bearer $RESEND_API_KEY")

    EXISTING_DOMAIN=$(echo "$DOMAINS_LIST" | python3 -c "
import sys, json
data = json.load(sys.stdin)
for d in data.get('data', []):
    if d.get('name') == '$EXTRACTED_DOMAIN':
        print(f\"{d.get('id')}|{d.get('status')}\")
        break
" 2>/dev/null)

    if [ -n "$EXISTING_DOMAIN" ]; then
      DOMAIN_ID=$(echo "$EXISTING_DOMAIN" | cut -d'|' -f1)
      DOMAIN_STATUS=$(echo "$EXISTING_DOMAIN" | cut -d'|' -f2)
      DOMAIN_NAME="$EXTRACTED_DOMAIN"

      if [ "$DOMAIN_STATUS" = "verified" ]; then
        print_success "ドメイン $EXTRACTED_DOMAIN は認証済みです"
      else
        print_warning "ドメイン $EXTRACTED_DOMAIN は未認証です (ステータス: $DOMAIN_STATUS)"
        DOMAIN_ACTION="dns_setup"
      fi
    else
      print_warning "ドメイン $EXTRACTED_DOMAIN はResendに登録されていません"
      printf "このドメインを登録しますか？ (Y/n): "
      read REGISTER_DOMAIN
      REGISTER_DOMAIN=${REGISTER_DOMAIN:-y}

      if [ "$REGISTER_DOMAIN" = "y" ] || [ "$REGISTER_DOMAIN" = "Y" ]; then
        DOMAIN_NAME="$EXTRACTED_DOMAIN"
        DOMAIN_ACTION="register"
      fi
    fi
  fi
fi

# 手動でドメイン設定する場合のメニュー
if [ -z "$DOMAIN_ACTION" ] && [ -n "$RESEND_API_KEY" ]; then
  echo ""
  print_info "独自ドメインを設定すると、プロフェッショナルなメールアドレスが使用できます。"
  echo ""
  echo "  1) 新規ドメインを登録"
  echo "  2) 既存ドメインの認証状況を確認"
  echo "  3) スキップ"
  echo ""
  printf "選択してください [3]: "
  read DOMAIN_ACTION
  DOMAIN_ACTION=${DOMAIN_ACTION:-3}
fi

DNS_RECORDS=""

# ドメイン認証状況を確認・更新する関数
check_domain_status() {
  local domain_id=$1
  local domain_name=$2

  print_info "認証状況を確認中..."
  VERIFY_RESPONSE=$(curl -s "https://api.resend.com/domains/$domain_id" \
    -H "Authorization: Bearer $RESEND_API_KEY")

  STATUS=$(echo "$VERIFY_RESPONSE" | grep -o '"status":"[^"]*"' | cut -d'"' -f4)

  if [ "$STATUS" = "verified" ]; then
    print_success "ドメインは認証済みです！"
    # 認証済みの場合、送信元メールアドレスを更新するか確認
    printf "送信元メールアドレスをこのドメインに更新しますか？ (Y/n): "
    read UPDATE_EMAIL
    UPDATE_EMAIL=${UPDATE_EMAIL:-y}
    if [ "$UPDATE_EMAIL" = "y" ] || [ "$UPDATE_EMAIL" = "Y" ]; then
      printf "メールアドレスのローカル部分を入力（例: noreply）: "
      read EMAIL_LOCAL
      EMAIL_LOCAL=${EMAIL_LOCAL:-noreply}
      RESEND_FROM_EMAIL="${EMAIL_LOCAL}@${domain_name}"
      print_success "送信元メールアドレスを ${RESEND_FROM_EMAIL} に更新します"
    fi
  elif [ "$STATUS" = "pending" ]; then
    print_warning "ドメインはまだ認証待ちです。DNSレコードを設定後、しばらくお待ちください。"

    # DNSレコードを表示するか確認
    printf "DNSレコードを表示しますか？ (y/N): "
    read SHOW_DNS
    SHOW_DNS=${SHOW_DNS:-n}
    if [ "$SHOW_DNS" = "y" ] || [ "$SHOW_DNS" = "Y" ]; then
      echo ""
      echo "$VERIFY_RESPONSE" | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin)
    records = data.get('records', [])
    for r in records:
        record_type = r.get('record', r.get('type', 'UNKNOWN'))
        name = r.get('name', '')
        value = r.get('value', '')
        ttl = r.get('ttl', 'Auto')
        priority = r.get('priority', '')
        status = r.get('status', '')
        print(f'タイプ: {record_type} [{status}]')
        print(f'名前: {name}')
        print(f'値: {value}')
        if priority:
            print(f'優先度: {priority}')
        print(f'TTL: {ttl}')
        print('---')
except Exception as e:
    print(f'DNSレコードの解析に失敗: {e}')
" 2>/dev/null || echo "$VERIFY_RESPONSE"
    fi
  elif [ "$STATUS" = "not_started" ]; then
    print_warning "ドメイン認証がまだ開始されていません。DNSレコードを設定してください。"
  else
    print_warning "認証状況: $STATUS"
  fi
}

# =============================================================================
# Cloudflare DNS設定（Resendダッシュボード経由）
# =============================================================================

# ResendダッシュボードでCloudflare DNS設定を案内
setup_cloudflare_via_resend() {
  local domain_name=$1

  echo ""
  echo "========================================="
  echo "   Cloudflare DNS設定"
  echo "========================================="
  echo ""
  print_info "ResendダッシュボードからCloudflareに直接DNS設定ができます。"
  echo ""
  echo "手順:"
  echo "  1. 以下のURLをブラウザで開く:"
  echo "     https://resend.com/domains"
  echo ""
  echo "  2. ドメイン '$domain_name' をクリック"
  echo ""
  echo "  3. [Sign in with Cloudflare] ボタンをクリック"
  echo ""
  echo "  4. Cloudflareにログインして認証を許可"
  echo ""
  echo "  5. DNSレコードが自動的に追加されます"
  echo ""

  # ブラウザで開くか確認
  printf "ブラウザでResendダッシュボードを開きますか？ (Y/n): "
  read OPEN_BROWSER
  OPEN_BROWSER=${OPEN_BROWSER:-y}

  if [ "$OPEN_BROWSER" = "y" ] || [ "$OPEN_BROWSER" = "Y" ]; then
    # macOS / Linux でブラウザを開く
    if [[ "$OSTYPE" == "darwin"* ]]; then
      open "https://resend.com/domains"
    elif command -v xdg-open &> /dev/null; then
      xdg-open "https://resend.com/domains"
    else
      print_warning "ブラウザを自動で開けませんでした。手動で開いてください。"
    fi
  fi

  echo ""
  print_warning "Cloudflare DNS設定が完了したら、Enterキーを押してください..."
  read -r

  return 0
}

# =============================================================================
# ドメイン認証ポーリング関数
# =============================================================================

# ドメイン認証が完了するまでポーリング
wait_for_domain_verification() {
  local domain_id=$1
  local domain_name=$2
  local max_attempts=${3:-30}  # デフォルト30回（5分間）
  local interval=${4:-10}      # デフォルト10秒間隔

  echo ""
  echo "========================================="
  echo "   ドメイン認証待ち"
  echo "========================================="
  echo ""
  print_info "ドメイン認証が完了するまでポーリングします..."
  print_info "最大待ち時間: $((max_attempts * interval / 60))分"
  print_info "（Ctrl+C でキャンセルできます）"
  echo ""

  local attempt=1
  while [ $attempt -le $max_attempts ]; do
    # 認証をトリガー（毎回）
    curl -s -X POST "https://api.resend.com/domains/$domain_id/verify" \
      -H "Authorization: Bearer $RESEND_API_KEY" > /dev/null 2>&1

    # 認証状況を確認
    VERIFY_RESPONSE=$(curl -s "https://api.resend.com/domains/$domain_id" \
      -H "Authorization: Bearer $RESEND_API_KEY")

    STATUS=$(echo "$VERIFY_RESPONSE" | grep -o '"status":"[^"]*"' | cut -d'"' -f4)

    # 各レコードのステータスを確認
    ALL_VERIFIED=$(echo "$VERIFY_RESPONSE" | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin)
    records = data.get('records', [])
    if not records:
        print('no_records')
    else:
        all_ok = all(r.get('status') == 'verified' for r in records)
        verified_count = sum(1 for r in records if r.get('status') == 'verified')
        total_count = len(records)
        print(f'verified:{verified_count}/{total_count}' if all_ok else f'pending:{verified_count}/{total_count}')
except:
    print('error')
" 2>/dev/null)

    if [ "$STATUS" = "verified" ]; then
      echo ""
      print_success "ドメイン認証が完了しました！"
      echo ""

      # 認証済みの場合、送信元メールアドレスを更新するか確認
      printf "送信元メールアドレスをこのドメインに更新しますか？ (Y/n): "
      read UPDATE_EMAIL
      UPDATE_EMAIL=${UPDATE_EMAIL:-y}
      if [ "$UPDATE_EMAIL" = "y" ] || [ "$UPDATE_EMAIL" = "Y" ]; then
        printf "メールアドレスのローカル部分を入力（例: noreply）: "
        read EMAIL_LOCAL
        EMAIL_LOCAL=${EMAIL_LOCAL:-noreply}
        RESEND_FROM_EMAIL="${EMAIL_LOCAL}@${domain_name}"
        print_success "送信元メールアドレスを ${RESEND_FROM_EMAIL} に更新します"
      fi
      return 0
    else
      # 進捗表示
      VERIFIED_INFO=$(echo "$ALL_VERIFIED" | grep -o '[0-9]*/[0-9]*')
      if [ -n "$VERIFIED_INFO" ]; then
        printf "\r[%d/%d] ステータス: %s (認証済みレコード: %s) " "$attempt" "$max_attempts" "$STATUS" "$VERIFIED_INFO"
      else
        printf "\r[%d/%d] ステータス: %s " "$attempt" "$max_attempts" "$STATUS"
      fi
    fi

    attempt=$((attempt + 1))
    sleep $interval
  done

  echo ""
  print_warning "タイムアウト: ドメイン認証がまだ完了していません。"
  print_info "DNS伝播には時間がかかる場合があります。"
  print_info "後で 'bun run setup:email' を再実行して認証状況を確認してください。"
  return 1
}

# ドメイン登録・DNS設定処理
# DOMAIN_ACTION: "register" = 自動検出で新規登録, "dns_setup" = 自動検出でDNS設定, "1" = 手動で新規登録
if [ "$DOMAIN_ACTION" = "1" ] || [ "$DOMAIN_ACTION" = "register" ] || [ "$DOMAIN_ACTION" = "dns_setup" ]; then

  # 手動選択の場合のみドメイン名を入力
  if [ "$DOMAIN_ACTION" = "1" ]; then
    echo ""
    printf "ドメイン名を入力（例: yourdomain.com）: "
    read DOMAIN_NAME
  fi

  if [ -n "$DOMAIN_NAME" ]; then
    # dns_setup の場合は既にDOMAIN_IDがある
    if [ "$DOMAIN_ACTION" = "dns_setup" ] && [ -n "$DOMAIN_ID" ]; then
      print_info "ドメイン情報を取得中..."
      DOMAIN_RESPONSE=$(curl -s "https://api.resend.com/domains/$DOMAIN_ID" \
        -H "Authorization: Bearer $RESEND_API_KEY")
    # register または 手動選択の場合
    elif [ "$DOMAIN_ACTION" = "register" ] || [ "$DOMAIN_ACTION" = "1" ]; then
      # まず既存ドメイン一覧を取得して確認
      print_info "ドメイン情報を確認中..."
      DOMAINS_LIST=$(curl -s "https://api.resend.com/domains" \
        -H "Authorization: Bearer $RESEND_API_KEY")

      EXISTING_DOMAIN_ID=$(echo "$DOMAINS_LIST" | python3 -c "
import sys, json
data = json.load(sys.stdin)
for d in data.get('data', []):
    if d.get('name') == '$DOMAIN_NAME':
        print(d.get('id', ''))
        break
" 2>/dev/null)

      if [ -n "$EXISTING_DOMAIN_ID" ]; then
        # 既存ドメインがある場合
        print_success "ドメインは既に登録されています (ID: $EXISTING_DOMAIN_ID)"
        DOMAIN_ID="$EXISTING_DOMAIN_ID"
        DOMAIN_RESPONSE=$(curl -s "https://api.resend.com/domains/$DOMAIN_ID" \
          -H "Authorization: Bearer $RESEND_API_KEY")
      else
        # 新規登録
        print_info "Resend にドメインを登録中..."
        DOMAIN_RESPONSE=$(curl -s -X POST "https://api.resend.com/domains" \
          -H "Authorization: Bearer $RESEND_API_KEY" \
          -H "Content-Type: application/json" \
          -d "{\"name\": \"$DOMAIN_NAME\"}")

        if echo "$DOMAIN_RESPONSE" | grep -q '"statusCode"'; then
          ERROR_MSG=$(echo "$DOMAIN_RESPONSE" | grep -o '"message":"[^"]*"' | cut -d'"' -f4)
          print_error "ドメイン登録に失敗しました: $ERROR_MSG"
          DOMAIN_NAME=""
        else
          DOMAIN_ID=$(echo "$DOMAIN_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
          print_success "ドメインを登録しました (ID: $DOMAIN_ID)"
        fi
      fi
    fi

    # ドメイン情報が取得できた場合はDNS設定へ
    if [ -n "$DOMAIN_ID" ] && [ -n "$DOMAIN_RESPONSE" ]; then
      # DNSレコードを取得
      echo ""
      echo "========================================="
      echo "   DNS設定が必要です"
      echo "========================================="
      echo ""
      print_warning "以下のDNSレコードをドメインのDNS設定に追加してください:"
      echo ""

      # レコード情報を抽出して表示
      echo "$DOMAIN_RESPONSE" | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin)
    records = data.get('records', [])
    for r in records:
        record_type = r.get('record', r.get('type', 'UNKNOWN'))
        name = r.get('name', '')
        value = r.get('value', '')
        ttl = r.get('ttl', 'Auto')
        priority = r.get('priority', '')
        status = r.get('status', '')
        status_mark = '✓' if status == 'verified' else '○'
        print(f'{status_mark} タイプ: {record_type} [{status}]')
        print(f'  名前: {name}')
        print(f'  値: {value}')
        if priority:
            print(f'  優先度: {priority}')
        print(f'  TTL: {ttl}')
        print('')
except Exception as e:
    print(f'DNSレコードの解析に失敗: {e}')
" 2>/dev/null || {
        # python3がない場合はJSONをそのまま表示
        print_info "DNSレコード情報:"
        echo "$DOMAIN_RESPONSE"
      }

      echo ""
      print_info "DNS設定後、ドメイン認証の確認には数分〜数時間かかる場合があります。"
      print_info "認証状況は Resend ダッシュボードで確認できます: https://resend.com/domains"

      # Cloudflare DNS設定オプション
      echo ""
      printf "Cloudflare を使用していますか？ (Y/n): "
      read USE_CLOUDFLARE
      USE_CLOUDFLARE=${USE_CLOUDFLARE:-y}

      if [ "$USE_CLOUDFLARE" = "y" ] || [ "$USE_CLOUDFLARE" = "Y" ]; then
        # ResendダッシュボードでCloudflare DNS設定を案内
        setup_cloudflare_via_resend "$DOMAIN_NAME"

        # DNS設定後、ポーリングで認証待ち
        echo ""
        print_info "DNS設定が完了しました。ドメイン認証を確認します..."
        wait_for_domain_verification "$DOMAIN_ID" "$DOMAIN_NAME" 30 10
      else
        # Cloudflare以外の場合は手動設定
        echo ""
        echo "========================================="
        echo "   DNSプロバイダーでの手動設定"
        echo "========================================="
        echo ""
        print_info "お使いのDNSプロバイダーで以下のレコードを設定してください。"
        echo ""
        echo "■ 主要なDNSプロバイダーの設定画面:"
        echo ""
        echo "  ・AWS Route 53:"
        echo "    https://console.aws.amazon.com/route53/"
        echo "    → Hosted zones → ドメイン選択 → Create record"
        echo ""
        echo "  ・Google Cloud DNS:"
        echo "    https://console.cloud.google.com/net-services/dns"
        echo "    → ゾーン選択 → レコードセットを追加"
        echo ""
        echo "  ・お名前.com:"
        echo "    https://navi.onamae.com/domain"
        echo "    → ドメイン設定 → DNS設定 → DNSレコード設定"
        echo ""
        echo "  ・さくらのドメイン:"
        echo "    https://secure.sakura.ad.jp/menu/domain/"
        echo "    → ドメイン一覧 → ゾーン編集"
        echo ""
        echo "  ・ムームードメイン:"
        echo "    https://muumuu-domain.com/"
        echo "    → ドメイン管理 → DNS設定"
        echo ""
        echo "----------------------------------------"
        echo "設定するDNSレコード:"
        echo "----------------------------------------"
        echo ""

        # DNSレコードを再表示（コピペ用にフォーマット）
        echo "$DOMAIN_RESPONSE" | python3 -c '
import sys, json
data = json.load(sys.stdin)
records = data.get("records", [])
for r in records:
    rec_type = r.get("type", "TXT")
    name = r.get("name", "")
    value = r.get("value", "")
    priority = r.get("priority", "")
    print(f"レコード {records.index(r) + 1}:")
    print(f"  タイプ: {rec_type}")
    print(f"  名前:   {name}")
    if rec_type == "MX":
        print(f"  優先度: {priority}")
    print(f"  値:     {value}")
    print()
' 2>/dev/null

        echo "----------------------------------------"
        print_warning "重要な注意点:"
        echo "  ・TXTレコードの値は引用符（\"\"）で囲まないでください"
        echo "  ・MXレコードは優先度の設定が必要です"
        echo "  ・TTLは3600（1時間）または自動を推奨"
        echo "  ・プロキシ/CDN機能は無効にしてください"
        echo ""

        printf "DNS設定が完了したらEnterキーを押してください..."
        read -r

        # 認証確認
        echo ""
        printf "ドメイン認証をポーリングで待機しますか？ (Y/n): "
        read WAIT_FOR_VERIFY
        WAIT_FOR_VERIFY=${WAIT_FOR_VERIFY:-y}

        if [ "$WAIT_FOR_VERIFY" = "y" ] || [ "$WAIT_FOR_VERIFY" = "Y" ]; then
          wait_for_domain_verification "$DOMAIN_ID" "$DOMAIN_NAME" 30 10
        else
          print_info "後で 'bun run setup:email' を再実行して認証状況を確認してください。"
        fi
      fi
    fi
  fi

# 2) 既存ドメインの認証状況を確認
elif [ "$DOMAIN_ACTION" = "2" ]; then
  echo ""
  print_info "登録済みドメインを取得中..."

  # 登録済みドメイン一覧を取得
  DOMAINS_RESPONSE=$(curl -s "https://api.resend.com/domains" \
    -H "Authorization: Bearer $RESEND_API_KEY")

  # ドメイン一覧を表示
  echo ""
  echo "登録済みドメイン:"
  echo ""

  DOMAIN_LIST=$(echo "$DOMAINS_RESPONSE" | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin)
    domains = data.get('data', [])
    for i, d in enumerate(domains, 1):
        name = d.get('name', '')
        status = d.get('status', '')
        domain_id = d.get('id', '')
        print(f'{i}) {name} [{status}] (ID: {domain_id})')
except Exception as e:
    print(f'ドメイン一覧の解析に失敗: {e}')
" 2>/dev/null)

  if [ -z "$DOMAIN_LIST" ] || echo "$DOMAIN_LIST" | grep -q "解析に失敗"; then
    print_warning "登録済みドメインがないか、取得に失敗しました。"
  else
    echo "$DOMAIN_LIST"
    echo ""
    printf "確認したいドメインのIDを入力: "
    read SELECTED_DOMAIN_ID

    if [ -n "$SELECTED_DOMAIN_ID" ]; then
      # ドメイン名を取得
      SELECTED_DOMAIN_NAME=$(echo "$DOMAINS_RESPONSE" | python3 -c "
import sys, json
data = json.load(sys.stdin)
for d in data.get('data', []):
    if d.get('id') == '$SELECTED_DOMAIN_ID':
        print(d.get('name', ''))
        break
" 2>/dev/null)

      if [ -n "$SELECTED_DOMAIN_NAME" ]; then
        DOMAIN_NAME="$SELECTED_DOMAIN_NAME"
        DOMAIN_ID="$SELECTED_DOMAIN_ID"
        check_domain_status "$DOMAIN_ID" "$DOMAIN_NAME"
      else
        print_error "指定されたドメインが見つかりませんでした。"
      fi
    fi
  fi

# 3) スキップ
elif [ "$DOMAIN_ACTION" = "3" ] || [ -z "$DOMAIN_ACTION" ]; then
  if [ -z "$RESEND_API_KEY" ]; then
    print_warning "APIキーが設定されていないため、ドメイン設定をスキップします。"
  fi
fi

# =============================================================================
# 5. 確認
# =============================================================================

echo ""
echo "========================================="
echo "   設定内容の確認"
echo "========================================="
echo ""

if [ -n "$RESEND_API_KEY" ]; then
  echo "RESEND_API_KEY: ${RESEND_API_KEY:0:8}..."
else
  echo "RESEND_API_KEY: (未設定)"
fi
echo "RESEND_FROM_EMAIL: $RESEND_FROM_EMAIL"
echo "RESEND_FROM_NAME: $RESEND_FROM_NAME"
if [ -n "$DOMAIN_NAME" ]; then
  echo "カスタムドメイン: $DOMAIN_NAME"
fi

echo ""
printf "この設定で続行しますか？ (Y/n): "
read CONFIRM
CONFIRM=${CONFIRM:-y}

if [ "$CONFIRM" != "y" ] && [ "$CONFIRM" != "Y" ]; then
  print_warning "キャンセルしました"
  exit 0
fi

# =============================================================================
# 6. 環境変数を更新
# =============================================================================

echo ""
print_info ".env ファイルを更新中..."

# .env を更新
if [ -n "$RESEND_API_KEY" ]; then
  update_env_file "$ENV_FILE" "RESEND_API_KEY" "$RESEND_API_KEY"
fi
update_env_file "$ENV_FILE" "RESEND_FROM_EMAIL" "$RESEND_FROM_EMAIL"
update_env_file "$ENV_FILE" "RESEND_FROM_NAME" "\"$RESEND_FROM_NAME\""

print_success ".env を更新しました"

# .env.example も更新（値は空またはサンプル値）
print_info ".env.example を更新中..."

# RESEND_API_KEY が .env.example になければ追加
if ! grep -q "^RESEND_API_KEY=" "$ENV_EXAMPLE_FILE"; then
  echo "" >> "$ENV_EXAMPLE_FILE"
  echo "# Resend (メール送信サービス)" >> "$ENV_EXAMPLE_FILE"
  echo "RESEND_API_KEY=" >> "$ENV_EXAMPLE_FILE"
fi

# RESEND_FROM_EMAIL を更新
update_env_file "$ENV_EXAMPLE_FILE" "RESEND_FROM_EMAIL" "onboarding@resend.dev"

# RESEND_FROM_NAME が .env.example になければ追加
if ! grep -q "^RESEND_FROM_NAME=" "$ENV_EXAMPLE_FILE"; then
  update_env_file "$ENV_EXAMPLE_FILE" "RESEND_FROM_NAME" "\"Your App\""
fi

print_success ".env.example を更新しました"

# =============================================================================
# 7. Vercel 環境変数設定（オプション）
# =============================================================================

echo ""
echo "----------------------------------------"
echo "7. Vercel 環境変数設定（オプション）"
echo "----------------------------------------"
echo ""

if [ -n "$RESEND_API_KEY" ]; then
  printf "Vercel に環境変数を設定しますか？ (y/N): "
  read SETUP_VERCEL_ENV
  SETUP_VERCEL_ENV=${SETUP_VERCEL_ENV:-n}

  if [ "$SETUP_VERCEL_ENV" = "y" ] || [ "$SETUP_VERCEL_ENV" = "Y" ]; then
    # Vercel CLIの確認
    if ! command -v vercel &> /dev/null; then
      print_error "Vercel CLI がインストールされていません"
      print_info "インストール: npm i -g vercel"
    else
      # ログイン状態の確認
      VERCEL_USER=$(vercel whoami 2>/dev/null)
      if [ -z "$VERCEL_USER" ]; then
        print_warning "Vercel にログインしていません"
        printf "Vercel にログインしますか？ (Y/n): "
        read DO_VERCEL_LOGIN
        DO_VERCEL_LOGIN=${DO_VERCEL_LOGIN:-y}
        if [ "$DO_VERCEL_LOGIN" = "y" ] || [ "$DO_VERCEL_LOGIN" = "Y" ]; then
          vercel login
          VERCEL_USER=$(vercel whoami 2>/dev/null)
        fi
      fi

      if [ -n "$VERCEL_USER" ]; then
        print_success "Vercel ログイン中: $VERCEL_USER"
        echo ""

        # 現在リンクされているプロジェクトを確認
        LINKED_PROJECT_NAME=""
        LINKED_ORG_ID=""
        if [ -f "$PROJECT_DIR/.vercel/project.json" ]; then
          # project.json から直接プロジェクト名とorgIdを取得
          LINKED_PROJECT_NAME=$(cat "$PROJECT_DIR/.vercel/project.json" 2>/dev/null | grep -o '"projectName":"[^"]*"' | cut -d'"' -f4)
          LINKED_ORG_ID=$(cat "$PROJECT_DIR/.vercel/project.json" 2>/dev/null | grep -o '"orgId":"[^"]*"' | cut -d'"' -f4)

          if [ -n "$LINKED_PROJECT_NAME" ]; then
            print_info "現在リンク中のプロジェクト: $LINKED_PROJECT_NAME"
            printf "このプロジェクトを使用しますか？ (Y/n): "
            read USE_LINKED
            USE_LINKED=${USE_LINKED:-y}
            if [ "$USE_LINKED" = "y" ] || [ "$USE_LINKED" = "Y" ]; then
              VERCEL_PROJECT="$LINKED_PROJECT_NAME"
              VERCEL_SCOPE="$LINKED_ORG_ID"
            fi
          fi
        fi

        # リンク済みプロジェクトを使わない場合、一覧から選択
        if [ -z "$VERCEL_PROJECT" ]; then
          # チーム一覧を取得
          print_info "Vercel チーム一覧を取得中..."
          VERCEL_TEAMS=$(vercel team ls 2>/dev/null | tail -n +5 | awk '{print $1}' | grep -v "^$")

          if [ -n "$VERCEL_TEAMS" ]; then
            echo ""
            echo "チーム一覧:"
            echo ""
            i=1
            echo "$VERCEL_TEAMS" | while read -r team; do
              echo "  $i) $team"
              i=$((i + 1))
            done
            echo "  0) 個人アカウント"
            echo ""

            printf "チームを選択 [0]: "
            read TEAM_INPUT
            TEAM_INPUT=${TEAM_INPUT:-0}

            if [ "$TEAM_INPUT" != "0" ] && [[ "$TEAM_INPUT" =~ ^[0-9]+$ ]]; then
              VERCEL_SCOPE=$(echo "$VERCEL_TEAMS" | sed -n "${TEAM_INPUT}p")
            fi
          fi

          # プロジェクト一覧を取得
          print_info "Vercel プロジェクト一覧を取得中..."
          if [ -n "$VERCEL_SCOPE" ]; then
            VERCEL_PROJECTS=$(vercel project ls --scope "$VERCEL_SCOPE" 2>/dev/null | tail -n +4 | awk '{print $1}' | grep -v "^$" | head -20)
          else
            VERCEL_PROJECTS=$(vercel project ls 2>/dev/null | tail -n +4 | awk '{print $1}' | grep -v "^$" | head -20)
          fi

          if [ -z "$VERCEL_PROJECTS" ] || echo "$VERCEL_PROJECTS" | grep -q "No projects"; then
            print_warning "プロジェクトが見つかりません"
            printf "プロジェクト名を直接入力してください: "
            read VERCEL_PROJECT
          else
            echo ""
            echo "プロジェクト一覧:"
            echo ""
            i=1
            echo "$VERCEL_PROJECTS" | while read -r proj; do
              echo "  $i) $proj"
              i=$((i + 1))
            done
            echo ""

            printf "プロジェクト名を入力（または番号）: "
            read VERCEL_PROJECT_INPUT

            # 番号が入力された場合はプロジェクト名に変換
            if [[ "$VERCEL_PROJECT_INPUT" =~ ^[0-9]+$ ]]; then
              VERCEL_PROJECT=$(echo "$VERCEL_PROJECTS" | sed -n "${VERCEL_PROJECT_INPUT}p")
            else
              VERCEL_PROJECT="$VERCEL_PROJECT_INPUT"
            fi
          fi
        fi

        # プロジェクトが選択された場合、環境変数を設定
        if [ -n "$VERCEL_PROJECT" ]; then
          print_info "プロジェクト: $VERCEL_PROJECT"
          echo ""

          # 環境選択
          echo "設定する環境:"
          echo "  1) Production のみ"
          echo "  2) Preview のみ"
          echo "  3) Development のみ"
          echo "  4) すべて（Production + Preview + Development）"
          echo ""
          printf "選択してください [4]: "
          read ENV_CHOICE
          ENV_CHOICE=${ENV_CHOICE:-4}

          # 環境を配列で管理
          case $ENV_CHOICE in
            1) ENVS="production" ;;
            2) ENVS="preview" ;;
            3) ENVS="development" ;;
            *) ENVS="production preview development" ;;
          esac

          echo ""
          print_info "環境変数を設定中..."

          # スコープオプションを構築
          SCOPE_OPT=""
          if [ -n "$VERCEL_SCOPE" ]; then
            SCOPE_OPT="--scope $VERCEL_SCOPE"
          fi

          # 各環境に環境変数を設定（プロジェクトディレクトリで実行）
          for ENV in $ENVS; do
            # RESEND_API_KEY を設定
            if echo "$RESEND_API_KEY" | vercel env add RESEND_API_KEY $ENV $SCOPE_OPT --cwd "$PROJECT_DIR" --force 2>/dev/null; then
              print_success "RESEND_API_KEY ($ENV) を設定しました"
            else
              print_warning "RESEND_API_KEY ($ENV) の設定に失敗"
            fi

            # RESEND_FROM_EMAIL を設定
            if echo "$RESEND_FROM_EMAIL" | vercel env add RESEND_FROM_EMAIL $ENV $SCOPE_OPT --cwd "$PROJECT_DIR" --force 2>/dev/null; then
              print_success "RESEND_FROM_EMAIL ($ENV) を設定しました"
            else
              print_warning "RESEND_FROM_EMAIL ($ENV) の設定に失敗"
            fi

            # RESEND_FROM_NAME を設定
            if echo "$RESEND_FROM_NAME" | vercel env add RESEND_FROM_NAME $ENV $SCOPE_OPT --cwd "$PROJECT_DIR" --force 2>/dev/null; then
              print_success "RESEND_FROM_NAME ($ENV) を設定しました"
            else
              print_warning "RESEND_FROM_NAME ($ENV) の設定に失敗"
            fi
          done

          echo ""
          print_info "Vercel ダッシュボードで確認: https://vercel.com/${VERCEL_USER}/${VERCEL_PROJECT}/settings/environment-variables"
        else
          print_warning "プロジェクトが選択されませんでした"
        fi
      fi
    fi
  else
    print_info "後で 'vercel env add RESEND_API_KEY' で設定できます"
  fi
else
  print_warning "APIキーが設定されていないため、Vercel設定をスキップします"
fi

# =============================================================================
# 8. Supabase SMTP 設定（Resend をカスタム SMTP として設定）
# =============================================================================

echo ""
echo "----------------------------------------"
echo "8. Supabase SMTP 設定"
echo "----------------------------------------"
echo ""

# Supabase SMTP設定関数（Management API使用）
setup_supabase_smtp() {
  local project_ref=$1
  local project_name=$2
  local access_token=$3

  echo ""
  if [ -n "$project_name" ]; then
    print_info "プロジェクト: $project_name ($project_ref)"
  else
    print_info "プロジェクト: $project_ref"
  fi
  print_info "SMTP 設定を適用中..."

  # Management API で SMTP 設定
  local api_response=$(curl -s -X PATCH "https://api.supabase.com/v1/projects/${project_ref}/config/auth" \
    -H "Authorization: Bearer $access_token" \
    -H "Content-Type: application/json" \
    -d "{
      \"smtp_admin_email\": \"$RESEND_FROM_EMAIL\",
      \"smtp_host\": \"smtp.resend.com\",
      \"smtp_port\": \"465\",
      \"smtp_user\": \"resend\",
      \"smtp_pass\": \"$RESEND_API_KEY\",
      \"smtp_sender_name\": \"$RESEND_FROM_NAME\"
    }")

  # レスポンスをチェック
  if echo "$api_response" | grep -q '"smtp_host"'; then
    print_success "SMTP 設定が完了しました！"
    return 0
  elif echo "$api_response" | grep -q '"error"'; then
    local error_msg=$(echo "$api_response" | grep -o '"message":"[^"]*"' | cut -d'"' -f4)
    print_error "設定に失敗しました: $error_msg"
    return 1
  else
    print_warning "設定結果を確認できませんでした"
    echo "$api_response"
    return 1
  fi
}

if [ -n "$RESEND_API_KEY" ]; then
  print_info "Supabase の Auth メールを Resend 経由で送信するには SMTP 設定が必要です。"
  echo ""
  printf "Supabase に SMTP 設定を行いますか？ (Y/n): "
  read SETUP_SUPABASE_SMTP
  SETUP_SUPABASE_SMTP=${SETUP_SUPABASE_SMTP:-y}

  if [ "$SETUP_SUPABASE_SMTP" = "y" ] || [ "$SETUP_SUPABASE_SMTP" = "Y" ]; then
    # Supabase CLI の確認
    if ! command -v supabase &> /dev/null; then
      print_error "Supabase CLI がインストールされていません"
      print_info "インストール: npm install -g supabase"
      print_info "または: brew install supabase/tap/supabase"
      echo ""
      print_warning "手動で設定する場合："
      print_info "  Supabase Dashboard → Authentication → Emails → SMTP Settings"
      echo ""
      echo "  ┌─────────────────────────────────────────────┐"
      echo "  │ Sender email: ${RESEND_FROM_EMAIL}          │"
      echo "  │ Sender name:  ${RESEND_FROM_NAME}           │"
      echo "  │ Host:         smtp.resend.com               │"
      echo "  │ Port:         465                           │"
      echo "  │ Username:     resend                        │"
      echo "  │ Password:     [Resend APIキー]              │"
      echo "  └─────────────────────────────────────────────┘"
      echo ""
    else
      SUPABASE_VERSION=$(supabase --version 2>/dev/null | head -1)
      print_success "Supabase CLI ($SUPABASE_VERSION)"

      # Supabase ログイン確認
      if ! supabase projects list &>/dev/null; then
        print_warning "Supabase にログインしていません"
        printf "Supabase にログインしますか？ (Y/n): "
        read DO_SUPABASE_LOGIN
        DO_SUPABASE_LOGIN=${DO_SUPABASE_LOGIN:-y}
        if [ "$DO_SUPABASE_LOGIN" = "y" ] || [ "$DO_SUPABASE_LOGIN" = "Y" ]; then
          supabase login
        fi
      fi

      # アクセストークンを取得（複数の場所をチェック）
      SUPABASE_ACCESS_TOKEN=""

      # 1. 環境変数
      if [ -n "$SUPABASE_ACCESS_TOKEN_ENV" ]; then
        SUPABASE_ACCESS_TOKEN="$SUPABASE_ACCESS_TOKEN_ENV"
      fi

      # 2. ~/.supabase/access-token (旧バージョン)
      if [ -z "$SUPABASE_ACCESS_TOKEN" ] && [ -f "$HOME/.supabase/access-token" ]; then
        SUPABASE_ACCESS_TOKEN=$(cat "$HOME/.supabase/access-token")
      fi

      # 3. ~/.config/supabase/access-token (XDG準拠)
      if [ -z "$SUPABASE_ACCESS_TOKEN" ] && [ -f "$HOME/.config/supabase/access-token" ]; then
        SUPABASE_ACCESS_TOKEN=$(cat "$HOME/.config/supabase/access-token")
      fi

      # 4. XDG_CONFIG_HOME/supabase/access-token
      if [ -z "$SUPABASE_ACCESS_TOKEN" ] && [ -n "$XDG_CONFIG_HOME" ] && [ -f "$XDG_CONFIG_HOME/supabase/access-token" ]; then
        SUPABASE_ACCESS_TOKEN=$(cat "$XDG_CONFIG_HOME/supabase/access-token")
      fi

      # アクセストークンがない場合は Personal Access Token の入力を求める
      if [ -z "$SUPABASE_ACCESS_TOKEN" ]; then
        print_warning "Supabase アクセストークンが見つかりません"
        echo ""
        print_info "Management API を使用するには Personal Access Token が必要です。"
        print_info "以下のURLで作成できます："
        echo "  https://supabase.com/dashboard/account/tokens"
        echo ""
        printf "ブラウザでトークン作成ページを開きますか？ (Y/n): "
        read OPEN_TOKEN_PAGE
        OPEN_TOKEN_PAGE=${OPEN_TOKEN_PAGE:-y}

        if [ "$OPEN_TOKEN_PAGE" = "y" ] || [ "$OPEN_TOKEN_PAGE" = "Y" ]; then
          if [[ "$OSTYPE" == "darwin"* ]]; then
            open "https://supabase.com/dashboard/account/tokens"
          elif command -v xdg-open &> /dev/null; then
            xdg-open "https://supabase.com/dashboard/account/tokens"
          fi
        fi

        echo ""
        printf "Personal Access Token を入力（スキップ: 空Enter）: "
        read -s INPUT_TOKEN
        echo ""

        if [ -n "$INPUT_TOKEN" ]; then
          SUPABASE_ACCESS_TOKEN="$INPUT_TOKEN"
          print_success "トークンを設定しました"
        fi
      fi

      if [ -z "$SUPABASE_ACCESS_TOKEN" ]; then
        print_warning "アクセストークンがないため、手動設定モードに切り替えます"
        echo ""
        print_info "以下のURLで SMTP 設定を行ってください："

        # .env から開発用プロジェクトを検出
        if [ -f "$ENV_FILE" ]; then
          SUPABASE_URL_FROM_ENV=$(grep "^NEXT_PUBLIC_SUPABASE_URL=" "$ENV_FILE" 2>/dev/null | cut -d'=' -f2- | tr -d '"')
          if [ -n "$SUPABASE_URL_FROM_ENV" ]; then
            DEV_PROJECT_REF=$(echo "$SUPABASE_URL_FROM_ENV" | sed 's|https://||' | cut -d'.' -f1)
            echo "  https://supabase.com/dashboard/project/${DEV_PROJECT_REF}/auth/smtp"
          fi
        fi
        echo ""
        echo "  ┌─────────────────────────────────────────────┐"
        echo "  │ 設定するSMTP情報                            │"
        echo "  ├─────────────────────────────────────────────┤"
        echo "  │ Sender email: ${RESEND_FROM_EMAIL}"
        echo "  │ Sender name:  ${RESEND_FROM_NAME}"
        echo "  │ Host:         smtp.resend.com"
        echo "  │ Port:         465"
        echo "  │ Username:     resend"
        echo "  │ Password:     ${RESEND_API_KEY}"
        echo "  └─────────────────────────────────────────────┘"
        echo ""

        printf "ブラウザで開きますか？ (Y/n): "
        read OPEN_MANUAL_SMTP
        OPEN_MANUAL_SMTP=${OPEN_MANUAL_SMTP:-y}

        if [ "$OPEN_MANUAL_SMTP" = "y" ] || [ "$OPEN_MANUAL_SMTP" = "Y" ]; then
          if [ -n "$DEV_PROJECT_REF" ]; then
            if [[ "$OSTYPE" == "darwin"* ]]; then
              open "https://supabase.com/dashboard/project/${DEV_PROJECT_REF}/auth/smtp"
            elif command -v xdg-open &> /dev/null; then
              xdg-open "https://supabase.com/dashboard/project/${DEV_PROJECT_REF}/auth/smtp"
            fi
          fi
        fi

        print_warning "設定が完了したら、Enterキーを押してください..."
        read -r
      fi

      if [ -n "$SUPABASE_ACCESS_TOKEN" ]; then
        # プロジェクト一覧を取得
        print_info "Supabase プロジェクト一覧を取得中..."
        SUPABASE_PROJECTS_RAW=$(supabase projects list 2>/dev/null)

        # 設定するSMTP情報を表示
        echo ""
        echo "  ┌─────────────────────────────────────────────┐"
        echo "  │ 設定するSMTP情報                            │"
        echo "  ├─────────────────────────────────────────────┤"
        echo "  │ Sender email: ${RESEND_FROM_EMAIL}"
        echo "  │ Sender name:  ${RESEND_FROM_NAME}"
        echo "  │ Host:         smtp.resend.com"
        echo "  │ Port:         465"
        echo "  │ Username:     resend"
        echo "  │ Password:     ${RESEND_API_KEY:0:8}..."
        echo "  └─────────────────────────────────────────────┘"
        echo ""

        # .env から開発用プロジェクトを検出
        DEV_PROJECT_REF=""
        DEV_PROJECT_NAME=""
        if [ -f "$ENV_FILE" ]; then
          SUPABASE_URL_FROM_ENV=$(grep "^NEXT_PUBLIC_SUPABASE_URL=" "$ENV_FILE" 2>/dev/null | cut -d'=' -f2- | tr -d '"')
          if [ -n "$SUPABASE_URL_FROM_ENV" ]; then
            DEV_PROJECT_REF=$(echo "$SUPABASE_URL_FROM_ENV" | sed 's|https://||' | cut -d'.' -f1)
            # パイプ区切りでプロジェクト名を取得（フィールド4がNAME）
            if [ -n "$SUPABASE_PROJECTS_RAW" ]; then
              DEV_PROJECT_NAME=$(echo "$SUPABASE_PROJECTS_RAW" | grep "$DEV_PROJECT_REF" | awk -F'|' '{gsub(/^[ \t]+|[ \t]+$/, "", $4); print $4}')
            fi
          fi
        fi

        # プロジェクト選択方法
        echo "設定するプロジェクトを選択してください:"
        echo ""
        echo "  1) 開発環境のみ"
        if [ -n "$DEV_PROJECT_NAME" ]; then
          echo "     → $DEV_PROJECT_NAME ($DEV_PROJECT_REF)"
        elif [ -n "$DEV_PROJECT_REF" ]; then
          echo "     → $DEV_PROJECT_REF"
        else
          echo "     → .env から検出されたプロジェクト（未検出）"
        fi
        echo "  2) 本番環境のみ（一覧から選択）"
        echo "  3) 開発環境 + 本番環境（両方）"
        echo "  4) 一覧から選択"
        echo "  5) スキップ"
        echo ""
        printf "選択してください [1]: "
        read SMTP_PROJECT_CHOICE
        SMTP_PROJECT_CHOICE=${SMTP_PROJECT_CHOICE:-1}

        SMTP_SETUP_PROJECTS=""

        case $SMTP_PROJECT_CHOICE in
          1)
            # 開発環境のみ
            if [ -n "$DEV_PROJECT_REF" ]; then
              SMTP_SETUP_PROJECTS="$DEV_PROJECT_REF:$DEV_PROJECT_NAME"
            else
              print_warning ".env からプロジェクトを検出できませんでした"
              printf "プロジェクトRef を入力: "
              read MANUAL_REF
              if [ -n "$MANUAL_REF" ]; then
                SMTP_SETUP_PROJECTS="$MANUAL_REF:"
              fi
            fi
            ;;
          2|3|4)
            # プロジェクト一覧から選択（パイプ区切りでパース：フィールド3=REF, フィールド4=NAME）
            SUPABASE_PROJECTS=$(echo "$SUPABASE_PROJECTS_RAW" | tail -n +3 | awk -F'|' '{gsub(/^[ \t]+|[ \t]+$/, "", $3); gsub(/^[ \t]+|[ \t]+$/, "", $4); print $3 "|" $4}')

            if [ -n "$SUPABASE_PROJECTS" ]; then
              echo ""
              echo "プロジェクト一覧:"
              echo ""
              i=1
              # 一覧を表示
              while IFS='|' read -r ref name; do
                if [ "$ref" = "$DEV_PROJECT_REF" ]; then
                  echo "  $i) $name ($ref) [開発環境]"
                else
                  echo "  $i) $name ($ref)"
                fi
                i=$((i + 1))
              done <<< "$SUPABASE_PROJECTS"
              echo ""

              if [ "$SMTP_PROJECT_CHOICE" = "3" ]; then
                # 開発 + 本番
                if [ -n "$DEV_PROJECT_REF" ]; then
                  SMTP_SETUP_PROJECTS="$DEV_PROJECT_REF:$DEV_PROJECT_NAME"
                fi
                printf "本番環境のプロジェクトを選択（番号）: "
                read PROD_PROJECT_INPUT

                if [[ "$PROD_PROJECT_INPUT" =~ ^[0-9]+$ ]]; then
                  PROD_LINE=$(echo "$SUPABASE_PROJECTS" | sed -n "${PROD_PROJECT_INPUT}p")
                  PROD_PROJECT_REF=$(echo "$PROD_LINE" | cut -d'|' -f1)
                  PROD_PROJECT_NAME=$(echo "$PROD_LINE" | cut -d'|' -f2)
                  if [ -n "$PROD_PROJECT_REF" ]; then
                    if [ -n "$SMTP_SETUP_PROJECTS" ]; then
                      SMTP_SETUP_PROJECTS="$SMTP_SETUP_PROJECTS $PROD_PROJECT_REF:$PROD_PROJECT_NAME"
                    else
                      SMTP_SETUP_PROJECTS="$PROD_PROJECT_REF:$PROD_PROJECT_NAME"
                    fi
                  fi
                fi
              else
                # 本番のみ or 一覧から選択
                printf "プロジェクトを選択（番号、複数選択はスペース区切り）: "
                read PROJECT_INPUTS

                for input in $PROJECT_INPUTS; do
                  if [[ "$input" =~ ^[0-9]+$ ]]; then
                    proj_line=$(echo "$SUPABASE_PROJECTS" | sed -n "${input}p")
                    proj_ref=$(echo "$proj_line" | cut -d'|' -f1)
                    proj_name=$(echo "$proj_line" | cut -d'|' -f2)
                    if [ -n "$proj_ref" ]; then
                      if [ -n "$SMTP_SETUP_PROJECTS" ]; then
                        SMTP_SETUP_PROJECTS="$SMTP_SETUP_PROJECTS $proj_ref:$proj_name"
                      else
                        SMTP_SETUP_PROJECTS="$proj_ref:$proj_name"
                      fi
                    fi
                  fi
                done
              fi
            else
              print_warning "プロジェクト一覧の取得に失敗しました"
              printf "プロジェクトRef を入力: "
              read MANUAL_REF
              if [ -n "$MANUAL_REF" ]; then
                SMTP_SETUP_PROJECTS="$MANUAL_REF:"
              fi
            fi
            ;;
          5)
            print_info "SMTP 設定をスキップしました"
            ;;
        esac

        # 選択されたプロジェクトに SMTP 設定を適用
        if [ -n "$SMTP_SETUP_PROJECTS" ]; then
          echo ""
          echo "========================================="
          echo "   SMTP 設定を適用"
          echo "========================================="

          SMTP_SUCCESS_COUNT=0
          SMTP_FAIL_COUNT=0

          for project_entry in $SMTP_SETUP_PROJECTS; do
            proj_ref=$(echo "$project_entry" | cut -d':' -f1)
            proj_name=$(echo "$project_entry" | cut -d':' -f2)

            if setup_supabase_smtp "$proj_ref" "$proj_name" "$SUPABASE_ACCESS_TOKEN"; then
              SMTP_SUCCESS_COUNT=$((SMTP_SUCCESS_COUNT + 1))

              # ダッシュボードを開くか確認
              printf "ブラウザで確認しますか？ (y/N): "
              read OPEN_SMTP_DASHBOARD
              OPEN_SMTP_DASHBOARD=${OPEN_SMTP_DASHBOARD:-n}

              if [ "$OPEN_SMTP_DASHBOARD" = "y" ] || [ "$OPEN_SMTP_DASHBOARD" = "Y" ]; then
                SMTP_SETTINGS_URL="https://supabase.com/dashboard/project/${proj_ref}/auth/smtp"
                if [[ "$OSTYPE" == "darwin"* ]]; then
                  open "$SMTP_SETTINGS_URL"
                elif command -v xdg-open &> /dev/null; then
                  xdg-open "$SMTP_SETTINGS_URL"
                fi
              fi
            else
              SMTP_FAIL_COUNT=$((SMTP_FAIL_COUNT + 1))

              # 失敗した場合は手動設定を案内
              echo ""
              print_warning "手動で設定する場合："
              echo "  https://supabase.com/dashboard/project/${proj_ref}/auth/smtp"
              echo ""
              printf "ブラウザで開きますか？ (Y/n): "
              read OPEN_MANUAL
              OPEN_MANUAL=${OPEN_MANUAL:-y}

              if [ "$OPEN_MANUAL" = "y" ] || [ "$OPEN_MANUAL" = "Y" ]; then
                SMTP_SETTINGS_URL="https://supabase.com/dashboard/project/${proj_ref}/auth/smtp"
                if [[ "$OSTYPE" == "darwin"* ]]; then
                  open "$SMTP_SETTINGS_URL"
                elif command -v xdg-open &> /dev/null; then
                  xdg-open "$SMTP_SETTINGS_URL"
                fi
                print_warning "設定が完了したら、Enterキーを押してください..."
                read -r
              fi
            fi
          done

          echo ""
          if [ $SMTP_SUCCESS_COUNT -gt 0 ]; then
            print_success "$SMTP_SUCCESS_COUNT 件のプロジェクトに SMTP 設定を適用しました"
          fi
          if [ $SMTP_FAIL_COUNT -gt 0 ]; then
            print_warning "$SMTP_FAIL_COUNT 件のプロジェクトで設定に失敗しました"
          fi
        fi
      fi
    fi
  else
    print_info "Supabase SMTP 設定をスキップしました"
    print_info "後で 'bun run setup:email' を再実行して設定できます"
  fi
else
  print_warning "APIキーが設定されていないため、Supabase SMTP 設定をスキップします"
fi

# =============================================================================
# 9. Supabase Auth メールテンプレート設定
# =============================================================================

echo ""
echo "----------------------------------------"
echo "9. Supabase Auth メールテンプレート設定"
echo "----------------------------------------"
echo ""
print_info "Auth関連メール（サインアップ確認、パスワードリセット等）は"
print_info "Supabaseダッシュボードで設定します。"
echo ""

# Supabase URLからプロジェクトIDを取得
SUPABASE_URL=""
if [ -f "$ENV_FILE" ]; then
  SUPABASE_URL=$(grep "^NEXT_PUBLIC_SUPABASE_URL=" "$ENV_FILE" 2>/dev/null | cut -d'=' -f2- | tr -d '"')
fi

if [ -n "$SUPABASE_URL" ]; then
  # https://xxx.supabase.co からプロジェクトIDを抽出
  SUPABASE_PROJECT_ID=$(echo "$SUPABASE_URL" | sed 's|https://||' | cut -d'.' -f1)

  echo "設定するテンプレート（サンプルあり）:"
  echo "  1. Confirm signup      - docs/spec/templates/email/confirm-signup.md"
  echo "  2. Magic Link          - docs/spec/templates/email/magic-link.md"
  echo "  3. Change Email        - docs/spec/templates/email/change-email.md"
  echo "  4. Reset Password      - docs/spec/templates/email/reset-password.md"
  echo ""

  printf "テンプレートファイルを開きますか？ (Y/n): "
  read OPEN_TEMPLATES
  OPEN_TEMPLATES=${OPEN_TEMPLATES:-y}

  if [ "$OPEN_TEMPLATES" = "y" ] || [ "$OPEN_TEMPLATES" = "Y" ]; then
    TEMPLATE_DIR="$PROJECT_DIR/docs/spec/templates/email"
    if [ -d "$TEMPLATE_DIR" ]; then
      # エディタで開く（VS Code優先）
      if command -v code &> /dev/null; then
        code "$TEMPLATE_DIR"
      elif [[ "$OSTYPE" == "darwin"* ]]; then
        open "$TEMPLATE_DIR"
      elif command -v xdg-open &> /dev/null; then
        xdg-open "$TEMPLATE_DIR"
      fi
      print_success "テンプレートフォルダを開きました"
    else
      print_warning "テンプレートフォルダが見つかりません: $TEMPLATE_DIR"
    fi
  fi
  echo ""

  printf "Supabaseダッシュボードを開いて設定しますか？ (Y/n): "
  read SETUP_SUPABASE_TEMPLATES
  SETUP_SUPABASE_TEMPLATES=${SETUP_SUPABASE_TEMPLATES:-y}

  if [ "$SETUP_SUPABASE_TEMPLATES" = "y" ] || [ "$SETUP_SUPABASE_TEMPLATES" = "Y" ]; then
    SUPABASE_TEMPLATES_URL="https://supabase.com/dashboard/project/${SUPABASE_PROJECT_ID}/auth/templates"

    print_info "ブラウザでSupabaseダッシュボードを開きます..."
    print_info "URL: $SUPABASE_TEMPLATES_URL"
    echo ""

    # ブラウザで開く
    if [[ "$OSTYPE" == "darwin"* ]]; then
      open "$SUPABASE_TEMPLATES_URL"
    elif command -v xdg-open &> /dev/null; then
      xdg-open "$SUPABASE_TEMPLATES_URL"
    else
      print_warning "ブラウザを自動で開けませんでした。上記URLを手動で開いてください。"
    fi

    echo ""
    print_warning "テンプレート設定が完了したら、Enterキーを押してください..."
    read -r
    print_success "Supabase Auth テンプレート設定完了"
  else
    print_info "後で https://supabase.com/dashboard/project/${SUPABASE_PROJECT_ID}/auth/templates で設定してください。"
  fi
else
  print_warning "NEXT_PUBLIC_SUPABASE_URL が設定されていません。"
  print_info "Supabase設定後、Auth → Email Templates でテンプレートを設定してください。"
fi

echo ""

# =============================================================================
# 10. テストメール送信（オプション）
# =============================================================================

if [ -n "$RESEND_API_KEY" ]; then
  echo ""
  echo "----------------------------------------"
  echo "10. テストメール送信（オプション）"
  echo "----------------------------------------"
  echo ""
  printf "テストメールを送信しますか？ (y/N): "
  read SEND_TEST
  SEND_TEST=${SEND_TEST:-n}

  if [ "$SEND_TEST" = "y" ] || [ "$SEND_TEST" = "Y" ]; then
    printf "送信先メールアドレスを入力 [system@if-tech.co.jp]: "
    read TEST_EMAIL
    TEST_EMAIL=${TEST_EMAIL:-system@if-tech.co.jp}

    if [ -n "$TEST_EMAIL" ]; then
      print_info "テストメールを送信中..."

      # Resend APIでテストメール送信
      SEND_RESPONSE=$(curl -s -X POST "https://api.resend.com/emails" \
        -H "Authorization: Bearer $RESEND_API_KEY" \
        -H "Content-Type: application/json" \
        -d "{
          \"from\": \"${RESEND_FROM_NAME} <${RESEND_FROM_EMAIL}>\",
          \"to\": \"$TEST_EMAIL\",
          \"subject\": \"Resend テストメール - セットアップ完了確認\",
          \"html\": \"<div style='font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;'><h1 style='color: #333;'>テストメール</h1><p style='color: #666;'>これはResendを使用したテストメールです。</p><div style='margin: 20px 0; padding: 15px; background-color: #e7f3ff; border-left: 4px solid #2196F3;'><p style='margin: 0; color: #333;'><strong>送信日時:</strong> $(date '+%Y-%m-%d %H:%M:%S')</p><p style='margin: 5px 0 0 0; color: #333;'><strong>送信元:</strong> ${RESEND_FROM_EMAIL}</p></div><p style='color: #666;'>メール送信機能が正常に動作しています。</p><hr style='margin: 30px 0; border: none; border-top: 1px solid #eee;' /><p style='color: #999; font-size: 12px;'>このメールは bun run setup:email から送信されました。</p></div>\"
        }")

      # レスポンスをチェック
      if echo "$SEND_RESPONSE" | grep -q '"id"'; then
        EMAIL_ID=$(echo "$SEND_RESPONSE" | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
        print_success "テストメールを送信しました！"
        print_info "メールID: $EMAIL_ID"
        print_info "送信先: $TEST_EMAIL"
      else
        ERROR_MSG=$(echo "$SEND_RESPONSE" | grep -o '"message":"[^"]*"' | cut -d'"' -f4)
        if [ -n "$ERROR_MSG" ]; then
          print_error "テストメール送信に失敗しました: $ERROR_MSG"
        else
          print_error "テストメール送信に失敗しました"
          echo "$SEND_RESPONSE"
        fi
      fi
    else
      print_warning "メールアドレスが入力されなかったため、テストメール送信をスキップしました。"
    fi
  fi
fi

# =============================================================================
# 完了
# =============================================================================

echo ""
echo "========================================="
echo "   セットアップ完了"
echo "========================================="
echo ""
print_success "Resend メール設定が完了しました！"
echo ""

if [ -z "$RESEND_API_KEY" ]; then
  print_warning "APIキーが設定されていません。"
  print_info "https://resend.com/api-keys でAPIキーを作成してください。"
  echo ""
fi

if [ "$RESEND_FROM_EMAIL" = "onboarding@resend.dev" ]; then
  print_warning "テスト用のメールアドレスが設定されています。"
  print_info "本番環境では独自ドメインのメールアドレスを設定してください。"
  print_info "再度このスクリプトを実行してカスタムドメインを設定できます。"
  echo ""
fi

if [ -n "$DOMAIN_NAME" ]; then
  print_info "カスタムドメイン設定:"
  print_info "  ドメイン: $DOMAIN_NAME"
  print_info "  認証状況は https://resend.com/domains で確認できます。"
  echo ""
fi

print_info "詳細: docs/development/email-guide.md"
echo ""
