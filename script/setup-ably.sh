#!/bin/bash

# =============================================================================
# Ably リアルタイムチャット設定セットアップスクリプト
# =============================================================================
#
# 概要:
#   Ably を使ったリアルタイムチャット機能のセットアップを対話形式で行います。
#   開発環境（dev）と本番環境（prod）の両方を一度に設定できます。
#
# 機能:
#   【前提条件チェック】
#   - Ably CLI のインストール確認（未インストール時はインストール方法を案内）
#   - Ably アカウントへのログイン状態確認
#   - ログイン時に必要な権限（read:app, write:app, read:key, write:key）の案内
#
#   【プロジェクト設定】
#   - プロジェクト名の入力（デフォルト: gitリポジトリ名）
#   - アプリ名の自動生成（dev-{プロジェクト名} / {プロジェクト名}）
#
#   【セットアップ方法】
#   - 新規Ablyアプリ作成モード
#   - 既存Ablyアプリ選択モード
#
#   【新規アプリ作成】
#   - 開発環境アプリの作成（dev-{プロジェクト名}）
#   - 本番環境アプリの作成（{プロジェクト名}）
#   - 既存アプリとの重複チェック
#   - APIキーの自動作成（publish, subscribe, presence, history権限）
#
#   【既存アプリ使用】
#   - 利用可能なアプリ一覧の表示
#   - App IDの入力による既存アプリの選択
#   - 既存APIキーの自動取得または手動入力
#
#   【環境変数設定】
#   - .env への開発用APIキー書き込み
#   - .env.example への開発用APIキー書き込み
#   - Vercel Production環境への本番用APIキー設定
#   - Vercel Preview/Development環境への開発用APIキー設定
#
#   【設定確認・完了】
#   - 設定内容の確認表示と続行確認
#   - 完了後のサマリー表示
#   - Ablyダッシュボードへのリンク案内
#   - 次のステップ（実装手順）の案内
#
# 前提条件:
#   - Ably アカウント: https://ably.com/
#   - Ably CLI: npm install -g @ably/cli
#   - Vercel CLI（Vercel環境変数設定時のみ必要）
#
# 使い方:
#   bun run setup:ably
#
# 関連ファイル:
#   - script/lib/common.sh  - 共通関数（print_info, print_success等）
#   - script/lib/vercel.sh  - Vercel環境変数設定関数
#
# 環境変数:
#   ABLY_API_KEY  - Ably APIキー（アプリケーションで使用）
#
# =============================================================================

set -e

# bunのグローバルパスをPATHに追加（bun add -g でインストールした場合）
if [ -d "$HOME/.bun/bin" ]; then
  export PATH="$HOME/.bun/bin:$PATH"
fi

# スクリプトのディレクトリを取得
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

# ライブラリを読み込み
source "$SCRIPT_DIR/lib/common.sh"

# =============================================================================
# グローバル変数
# =============================================================================

PROJECT_NAME=""
DEV_APP_NAME=""
PROD_APP_NAME=""
DEV_APP_ID=""
PROD_APP_ID=""
DEV_ABLY_API_KEY=""
PROD_ABLY_API_KEY=""

ENV_FILE="$PROJECT_DIR/.env"
ENV_EXAMPLE_FILE="$PROJECT_DIR/.env.example"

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
# 前提条件チェック
# =============================================================================

# Ably CLI チェック
check_ably_cli() {
  if ! command -v ably >/dev/null 2>&1; then
    print_error "Ably CLI がインストールされていません"
    echo ""
    print_info "インストール方法:"
    echo "  npm install -g @ably/cli"
    echo "  または"
    echo "  bun add -g @ably/cli"
    echo ""
    print_info "インストール後、再度このスクリプトを実行してください"
    exit 1
  fi

  ABLY_VERSION=$(ably --version 2>/dev/null | head -1)
  print_success "Ably CLI ($ABLY_VERSION)"
}

# Ably ログイン確認
check_ably_login() {
  if ! ably accounts current >/dev/null 2>&1; then
    print_warning "Ably にログインしていません"
    echo ""
    print_info "ブラウザでAblyログイン画面が開きます。"
    print_info "Access Token作成画面では以下の権限にチェックを入れてください："
    echo ""
    echo "  ┌─────────────────────────────────────────────┐"
    echo "  │ ✓ read:app   - アプリ一覧の取得            │"
    echo "  │ ✓ write:app  - アプリの新規作成            │"
    echo "  │ ✓ read:key   - APIキー一覧の取得           │"
    echo "  │ ✓ write:key  - APIキーの新規作成           │"
    echo "  │                                             │"
    echo "  │ ※ その他（rule, queue, namespace, stats）  │"
    echo "  │   は不要です                                │"
    echo "  └─────────────────────────────────────────────┘"
    echo ""
    printf "準備ができたらEnterを押してください..."
    read

    if ! ably login; then
      print_error "ログインに失敗しました"
      print_info "手動でログインしてください: ably login"
      exit 1
    fi
  fi
  print_success "Ably ログイン済み"
}

# =============================================================================
# プロジェクト設定
# =============================================================================

# プロジェクト名の入力
input_project_name() {
  # gitリポジトリ名をデフォルトとして使用
  DEFAULT_PROJECT_NAME=$(basename "$(git rev-parse --show-toplevel 2>/dev/null)" 2>/dev/null || echo "my-app")

  echo ""
  echo "----------------------------------------"
  echo "プロジェクト名の設定"
  echo "----------------------------------------"
  print_info "以下のAblyアプリが作成されます:"
  print_info "  開発環境: dev-{プロジェクト名}"
  print_info "  本番環境: {プロジェクト名}"
  echo ""
  printf "プロジェクト名 [%s]: " "$DEFAULT_PROJECT_NAME"
  read INPUT_PROJECT_NAME
  PROJECT_NAME=${INPUT_PROJECT_NAME:-$DEFAULT_PROJECT_NAME}

  DEV_APP_NAME="dev-${PROJECT_NAME}"
  PROD_APP_NAME="${PROJECT_NAME}"

  echo ""
  print_info "作成されるアプリ:"
  echo "  開発環境: $DEV_APP_NAME"
  echo "  本番環境: $PROD_APP_NAME"
}

# =============================================================================
# セットアップ方法選択
# =============================================================================

select_setup_method() {
  echo ""
  echo "----------------------------------------"
  echo "セットアップ方法の選択"
  echo "----------------------------------------"
  echo "  1) 新規Ablyアプリを作成"
  echo "  2) 既存Ablyアプリを使用"
  echo ""
  printf "選択 (1/2) [1]: "
  read SETUP_METHOD
  SETUP_METHOD=${SETUP_METHOD:-1}
}

# =============================================================================
# 新規アプリ作成
# =============================================================================

# アプリ名からApp IDを取得
get_app_id_by_name() {
  local app_name=$1
  local apps_output=$(ably apps list 2>/dev/null || echo "")

  # 出力形式:
  #   App ID: LdqGEA
  #   Name: dev-template_nextjs-reactnative
  # awkを使ってApp IDとNameをペアで処理
  echo "$apps_output" | awk -v target="$app_name" '
    /App ID:/ {
      gsub(/.*App ID:[[:space:]]*/, "")
      gsub(/[[:space:]].*/, "")
      current_id = $0
    }
    /Name:/ {
      gsub(/.*Name:[[:space:]]*/, "")
      if ($0 == target) {
        print current_id
        exit
      }
    }
  '
}

# Ablyアプリを作成
create_ably_app() {
  local app_name=$1
  local env_type=$2  # "dev" or "prod"

  print_info "Ablyアプリを作成中: $app_name"

  # 既存アプリをチェック
  local existing_id=$(get_app_id_by_name "$app_name")

  if [ -n "$existing_id" ]; then
    print_warning "アプリは既に存在します: $app_name (ID: $existing_id)"
    printf "既存のアプリを使用しますか？ (Y/n): "
    read USE_EXISTING
    USE_EXISTING=${USE_EXISTING:-y}

    if [ "$USE_EXISTING" = "y" ] || [ "$USE_EXISTING" = "Y" ]; then
      if [ "$env_type" = "dev" ]; then
        DEV_APP_ID="$existing_id"
      else
        PROD_APP_ID="$existing_id"
      fi
      print_success "既存アプリを使用します: $app_name (ID: $existing_id)"
      return 0
    fi
  fi

  # アプリ作成
  local create_result=$(ably apps create --name "$app_name" 2>&1)

  # "App ID:" 行からIDを抽出
  local app_id=$(echo "$create_result" | grep "App ID:" | grep -v "Account ID:" | sed 's/.*App ID:[[:space:]]*//' | sed 's/[[:space:]].*//')

  if [ -n "$app_id" ]; then
    if [ "$env_type" = "dev" ]; then
      DEV_APP_ID="$app_id"
    else
      PROD_APP_ID="$app_id"
    fi
    print_success "アプリを作成しました: $app_name (ID: $app_id)"
    return 0
  fi

  # 作成結果からIDを取得できなかった場合、リストから取得を試みる
  print_info "アプリ一覧から情報を取得中..."
  sleep 2

  local found_id=$(get_app_id_by_name "$app_name")

  if [ -n "$found_id" ]; then
    if [ "$env_type" = "dev" ]; then
      DEV_APP_ID="$found_id"
    else
      PROD_APP_ID="$found_id"
    fi
    print_success "アプリを作成しました: $app_name (ID: $found_id)"
    return 0
  fi

  print_error "アプリ作成に失敗しました: $app_name"
  echo "$create_result"
  return 1
}

# App IDからRootキー（全権限）を取得（秘密鍵付き）
get_root_key_from_app() {
  local app_id=$1

  # JSON形式で取得（秘密鍵を含む完全なキーを取得するため）
  local keys_json=$(ably auth keys list --app "$app_id" --json 2>/dev/null || echo '{"keys":[]}')

  # JSON出力形式（整形済みで改行あり）:
  # {"keys":[{"name":"Root","key":"APP_ID.KEY_ID:SECRET",...},...],"success":true}

  # 改行を削除してから処理
  local keys_json_oneline=$(echo "$keys_json" | tr -d '\n')

  # Rootキーの完全なkey（秘密鍵付き）を抽出
  local root_key=$(echo "$keys_json_oneline" | grep -o '"name": *"Root"[^}]*"key": *"[^"]*"' | grep -o '"key": *"[^"]*"' | sed 's/"key": *"//;s/"$//')

  if [ -n "$root_key" ]; then
    echo "$root_key"
    return 0
  fi

  # Rootがなければ最初のキーを返す
  local first_key=$(echo "$keys_json_oneline" | grep -o '"key": *"[^"]*"' | head -1 | sed 's/"key": *"//;s/"$//')
  echo "$first_key"
}

# APIキーを作成
create_api_key() {
  local app_id=$1
  local env_type=$2
  local key_name="chat-key-$(date +%Y%m%d)"

  print_info "APIキーを取得中 (app: $app_id)"

  # まず既存のキーを確認（Rootキーを優先）
  local existing_key=$(get_root_key_from_app "$app_id")

  if [ -n "$existing_key" ]; then
    print_info "既存のAPIキー（Root）を使用します"
    if [ "$env_type" = "dev" ]; then
      DEV_ABLY_API_KEY="$existing_key"
    else
      PROD_ABLY_API_KEY="$existing_key"
    fi
    print_success "APIキーを取得しました: ${existing_key:0:15}..."
    return 0
  fi

  # 新規キー作成を試みる
  print_info "新規APIキーを作成中..."
  local key_result=$(ably auth keys create --app "$app_id" --name "$key_name" 2>&1)

  # 結果からAPIキーを抽出
  local api_key=$(echo "$key_result" | grep -oE "[a-zA-Z0-9_.-]+:[a-zA-Z0-9_-]+" | head -1)

  if [ -n "$api_key" ]; then
    if [ "$env_type" = "dev" ]; then
      DEV_ABLY_API_KEY="$api_key"
    else
      PROD_ABLY_API_KEY="$api_key"
    fi
    print_success "APIキーを作成しました"
    return 0
  fi

  print_warning "APIキーの自動取得に失敗しました"
  print_info "Ablyダッシュボードから手動でAPIキーを作成してください:"
  echo "  https://ably.com/accounts"
  echo ""
  print_info "APIキー作成時のCapabilities設定："
  echo ""
  echo "  ┌─────────────────────────────────────────────┐"
  echo "  │ ✓ publish    - メッセージ送信              │"
  echo "  │ ✓ subscribe  - メッセージ受信              │"
  echo "  │ ✓ presence   - オンライン状態の表示        │"
  echo "  │ ✓ history    - 過去メッセージの取得        │"
  echo "  │                                             │"
  echo "  │ ※ push-subscribe, push-admin は           │"
  echo "  │   プッシュ通知が必要な場合のみ             │"
  echo "  └─────────────────────────────────────────────┘"
  echo ""
  printf "APIキーを手動入力 (スキップ: 空Enter): "
  read MANUAL_KEY

  if [ -n "$MANUAL_KEY" ]; then
    if [ "$env_type" = "dev" ]; then
      DEV_ABLY_API_KEY="$MANUAL_KEY"
    else
      PROD_ABLY_API_KEY="$MANUAL_KEY"
    fi
    print_success "APIキーを設定しました"
    return 0
  fi

  return 1
}

# 新規アプリセットアップ
setup_new_apps() {
  echo ""
  echo "========================================="
  echo "   新規Ablyアプリの作成"
  echo "========================================="

  # 開発環境アプリ作成
  echo ""
  print_info "[1/2] 開発環境アプリを作成"
  if create_ably_app "$DEV_APP_NAME" "dev"; then
    create_api_key "$DEV_APP_ID" "dev"
  fi

  # 本番環境アプリ作成
  echo ""
  print_info "[2/2] 本番環境アプリを作成"
  if create_ably_app "$PROD_APP_NAME" "prod"; then
    create_api_key "$PROD_APP_ID" "prod"
  fi
}

# =============================================================================
# 既存アプリ使用
# =============================================================================

select_existing_app() {
  local env_type=$1
  local env_label=$([ "$env_type" = "dev" ] && echo "開発" || echo "本番")

  echo ""
  echo "----------------------------------------"
  echo "【${env_label}環境用アプリの選択】"
  echo "----------------------------------------"

  # アプリ一覧をJSON形式で取得
  local apps_json=$(ably apps list --json 2>/dev/null || echo '{"apps":[]}')
  local apps_oneline=$(echo "$apps_json" | tr -d '\n')

  # アプリ名とIDの配列を作成
  local app_ids=()
  local app_names=()

  # JSONからアプリ情報を抽出（シンプルなパース）
  while IFS= read -r line; do
    local app_id=$(echo "$line" | sed 's/.*"id": *"//;s/".*//')
    local app_name=$(echo "$line" | sed 's/.*"name": *"//;s/".*//')
    if [ -n "$app_id" ] && [ -n "$app_name" ]; then
      app_ids+=("$app_id")
      app_names+=("$app_name")
    fi
  done < <(echo "$apps_json" | grep -E '"id"|"name"' | paste - - 2>/dev/null)

  # アプリが見つからない場合
  if [ ${#app_ids[@]} -eq 0 ]; then
    print_warning "利用可能なアプリが見つかりません"
    print_info "${env_label}環境の設定をスキップしました"
    return
  fi

  # 番号付きで一覧表示
  print_info "利用可能なアプリ一覧:"
  echo ""
  local i=1
  for idx in "${!app_ids[@]}"; do
    printf "  %d) %s (ID: %s)\n" "$i" "${app_names[$idx]}" "${app_ids[$idx]}"
    ((i++))
  done
  echo ""
  printf "  0) スキップ\n"
  echo ""

  # 番号で選択
  printf "${env_label}用アプリを選択 [0]: "
  read SELECTION
  SELECTION=${SELECTION:-0}

  if [ "$SELECTION" = "0" ]; then
    print_info "${env_label}環境の設定をスキップしました"
    return
  fi

  # 選択番号をインデックスに変換（1始まり → 0始まり）
  local selected_idx=$((SELECTION - 1))

  if [ $selected_idx -lt 0 ] || [ $selected_idx -ge ${#app_ids[@]} ]; then
    print_warning "無効な選択です。スキップします。"
    return
  fi

  local selected_app_id="${app_ids[$selected_idx]}"
  local selected_app_name="${app_names[$selected_idx]}"

  if [ "$env_type" = "dev" ]; then
    DEV_APP_ID="$selected_app_id"
    DEV_APP_NAME="$selected_app_name"
  else
    PROD_APP_ID="$selected_app_id"
    PROD_APP_NAME="$selected_app_name"
  fi

  print_success "選択: $selected_app_name (ID: $selected_app_id)"

  # キーを取得（秘密鍵付き）
  print_info "APIキーを取得中..."
  local api_key=$(get_root_key_from_app "$selected_app_id")

  if [ -n "$api_key" ]; then
    if [ "$env_type" = "dev" ]; then
      DEV_ABLY_API_KEY="$api_key"
    else
      PROD_ABLY_API_KEY="$api_key"
    fi
    print_success "${env_label}用APIキーを取得しました: ${api_key:0:15}..."
  else
    print_warning "APIキー取得に失敗しました。手動入力してください。"
    printf "APIキー: "
    read manual_key
    if [ -n "$manual_key" ]; then
      if [ "$env_type" = "dev" ]; then
        DEV_ABLY_API_KEY="$manual_key"
      else
        PROD_ABLY_API_KEY="$manual_key"
      fi
    fi
  fi
}

setup_existing_apps() {
  echo ""
  echo "========================================="
  echo "   既存Ablyアプリの選択"
  echo "========================================="

  select_existing_app "dev"
  select_existing_app "prod"
}

# =============================================================================
# 環境変数設定
# =============================================================================

update_env_files() {
  echo ""
  echo "========================================="
  echo "   環境変数の設定"
  echo "========================================="

  # .env.example を更新（開発キーをデフォルトとして）
  if [ -f "$ENV_EXAMPLE_FILE" ] && [ -n "$DEV_ABLY_API_KEY" ]; then
    print_info ".env.example を更新中..."
    update_env_file "$ENV_EXAMPLE_FILE" "ABLY_API_KEY" "$DEV_ABLY_API_KEY"
    print_success ".env.example を更新しました"
  fi

  # .env を更新（開発キー）
  if [ -n "$DEV_ABLY_API_KEY" ]; then
    print_info ".env を更新中..."
    update_env_file "$ENV_FILE" "ABLY_API_KEY" "$DEV_ABLY_API_KEY"
    print_success ".env を更新しました"
  fi
}

# Vercel プロジェクト情報を取得して表示
get_vercel_project_info() {
  local project_name=""
  local org_id=""
  local project_id=""

  if [ -f ".vercel/project.json" ]; then
    if command -v jq >/dev/null 2>&1; then
      project_id=$(jq -r '.projectId // empty' .vercel/project.json 2>/dev/null)
      org_id=$(jq -r '.orgId // empty' .vercel/project.json 2>/dev/null)
    else
      project_id=$(grep -o '"projectId"[[:space:]]*:[[:space:]]*"[^"]*"' .vercel/project.json 2>/dev/null | cut -d'"' -f4)
      org_id=$(grep -o '"orgId"[[:space:]]*:[[:space:]]*"[^"]*"' .vercel/project.json 2>/dev/null | cut -d'"' -f4)
    fi

    # vercel inspect でプロジェクト名を取得
    if [ -n "$project_id" ]; then
      project_name=$(vercel inspect 2>/dev/null | grep -E "^name" | head -1 | awk '{print $2}' || echo "")
      if [ -z "$project_name" ]; then
        project_name=$(vercel project ls 2>/dev/null | head -3 | tail -1 | awk '{print $1}' || echo "")
      fi
    fi
  fi

  echo "$project_name|$project_id|$org_id"
}

# Vercel環境変数を設定
setup_vercel_env() {
  echo ""
  printf "Vercel環境変数を設定しますか？ (Y/n): "
  read SETUP_VERCEL
  SETUP_VERCEL=${SETUP_VERCEL:-y}

  if [ "$SETUP_VERCEL" != "y" ] && [ "$SETUP_VERCEL" != "Y" ]; then
    print_info "Vercel環境変数設定をスキップしました"
    show_vercel_manual_setup_info
    return
  fi

  # vercel.sh の関数を使用
  if [ -f "$SCRIPT_DIR/lib/vercel.sh" ]; then
    source "$SCRIPT_DIR/lib/vercel.sh"
  else
    print_warning "vercel.sh が見つかりません。手動で設定してください。"
    show_vercel_manual_setup_info
    return
  fi

  # Vercelログイン確認
  check_vercel_login

  # Vercelプロジェクトリンク確認
  if ! check_vercel_link; then
    print_warning "Vercelプロジェクトにリンクされていません"
    show_vercel_manual_setup_info
    return
  fi

  # プロジェクト情報を取得して表示
  local project_info=$(get_vercel_project_info)
  local project_name=$(echo "$project_info" | cut -d'|' -f1)
  local project_id=$(echo "$project_info" | cut -d'|' -f2)

  echo ""
  echo "┌─────────────────────────────────────────────────────────────────┐"
  echo "│ Vercel プロジェクト情報                                         │"
  echo "├─────────────────────────────────────────────────────────────────┤"
  if [ -n "$project_name" ]; then
    printf "│ プロジェクト名: %-47s │\n" "$project_name"
  fi
  if [ -n "$project_id" ]; then
    printf "│ Project ID:     %-47s │\n" "$project_id"
  fi
  echo "│                                                                 │"
  echo "│ 環境変数設定ページ:                                             │"
  if [ -n "$project_name" ]; then
    printf "│   https://vercel.com/~/projects/%s/settings/environment-variables\n" "$project_name"
  else
    echo "│   https://vercel.com/ → プロジェクト → Settings → Environment Variables"
  fi
  echo "└─────────────────────────────────────────────────────────────────┘"
  echo ""

  printf "このプロジェクトに環境変数を設定しますか？ (Y/n): "
  read CONFIRM_VERCEL
  CONFIRM_VERCEL=${CONFIRM_VERCEL:-y}

  if [ "$CONFIRM_VERCEL" != "y" ] && [ "$CONFIRM_VERCEL" != "Y" ]; then
    print_info "Vercel環境変数設定をスキップしました"
    show_vercel_manual_setup_info
    return
  fi

  print_info "Vercel環境変数を設定中..."

  # Production環境に本番用キーを設定
  if [ -n "$PROD_ABLY_API_KEY" ]; then
    set_vercel_env_single "ABLY_API_KEY" "$PROD_ABLY_API_KEY" "production"
  fi

  # Preview/Development環境に開発用キーを設定
  if [ -n "$DEV_ABLY_API_KEY" ]; then
    set_vercel_env_preview_dev "ABLY_API_KEY" "$DEV_ABLY_API_KEY"
  fi

  print_success "Vercel環境変数を設定しました"

  # 設定確認用URLを表示
  echo ""
  print_info "設定を確認するには以下のURLにアクセスしてください:"
  if [ -n "$project_name" ]; then
    echo "  https://vercel.com/~/projects/${project_name}/settings/environment-variables"
  else
    echo "  https://vercel.com/ → プロジェクト → Settings → Environment Variables"
  fi
}

# 手動設定用の情報を表示
show_vercel_manual_setup_info() {
  echo ""
  print_info "手動で環境変数を設定する場合:"
  echo ""
  echo "  Vercel Dashboard → Settings → Environment Variables"
  echo "  https://vercel.com/ → プロジェクト → Settings → Environment Variables"
  echo ""

  if [ -n "$PROD_ABLY_API_KEY" ] || [ -n "$DEV_ABLY_API_KEY" ]; then
    echo "┌─────────────────────────────────────────────────────────────────┐"
    echo "│ 設定する環境変数                                               │"
    echo "├─────────────────────────────────────────────────────────────────┤"
    echo "│ 変数名: ABLY_API_KEY                                           │"
    echo "│                                                                 │"
    if [ -n "$PROD_ABLY_API_KEY" ]; then
      echo "│ 【Production 環境】                                             │"
      printf "│   値: %-58s │\n" "${PROD_ABLY_API_KEY:0:50}..."
    fi
    if [ -n "$DEV_ABLY_API_KEY" ]; then
      echo "│ 【Preview / Development 環境】                                  │"
      printf "│   値: %-58s │\n" "${DEV_ABLY_API_KEY:0:50}..."
    fi
    echo "└─────────────────────────────────────────────────────────────────┘"
  fi
}

# =============================================================================
# 確認・完了
# =============================================================================

confirm_settings() {
  echo ""
  echo "========================================="
  echo "   設定内容の確認"
  echo "========================================="
  echo ""

  echo "【開発環境】"
  echo "  アプリ名: ${DEV_APP_NAME:-N/A}"
  echo "  App ID: ${DEV_APP_ID:-N/A}"
  if [ -n "$DEV_ABLY_API_KEY" ]; then
    echo "  APIキー: ${DEV_ABLY_API_KEY:0:20}..."
  else
    echo "  APIキー: (未設定)"
  fi

  echo ""
  echo "【本番環境】"
  echo "  アプリ名: ${PROD_APP_NAME:-N/A}"
  echo "  App ID: ${PROD_APP_ID:-N/A}"
  if [ -n "$PROD_ABLY_API_KEY" ]; then
    echo "  APIキー: ${PROD_ABLY_API_KEY:0:20}..."
  else
    echo "  APIキー: (未設定)"
  fi

  echo ""
  printf "この設定で続行しますか？ (Y/n): "
  read CONFIRM
  CONFIRM=${CONFIRM:-y}

  if [ "$CONFIRM" != "y" ] && [ "$CONFIRM" != "Y" ]; then
    print_warning "キャンセルしました"
    exit 0
  fi
}

show_completion_message() {
  echo ""
  echo "========================================="
  echo "   セットアップ完了"
  echo "========================================="
  echo ""
  print_success "Ably リアルタイムチャット設定が完了しました！"
  echo ""

  print_info "設定内容:"
  if [ -n "$DEV_APP_NAME" ]; then
    echo "  開発環境アプリ: $DEV_APP_NAME"
  fi
  if [ -n "$PROD_APP_NAME" ]; then
    echo "  本番環境アプリ: $PROD_APP_NAME"
  fi

  if [ -n "$DEV_ABLY_API_KEY" ]; then
    echo "  開発用APIキー: ${DEV_ABLY_API_KEY:0:20}..."
  fi
  if [ -n "$PROD_ABLY_API_KEY" ]; then
    echo "  本番用APIキー: ${PROD_ABLY_API_KEY:0:20}..."
  fi

  echo ""
  print_info "環境変数設定:"
  echo "  .env, .env.example → 開発用APIキー"
  echo "  Vercel Production → 本番用APIキー"
  echo "  Vercel Preview/Development → 開発用APIキー"

  echo ""
  print_info "Ably Dashboard:"
  echo "  https://ably.com/accounts"
  echo ""

  print_info "次のステップ:"
  echo ""
  echo "  ✅ Ablyクライアントは既に実装済みです:"
  echo "     - サーバー側トークンAPI: src/app/api/ably/token/route.ts"
  echo "     - クライアント側フック: src/app/(dev)/chat/useAblyChat.ts"
  echo "     - チャットUI: src/app/(dev)/chat/ChatContent.tsx"
  echo ""
  echo "  動作確認:"
  echo "     bun dev → http://localhost:3000/chat にアクセス"
  echo ""
}

# =============================================================================
# メイン処理
# =============================================================================

main() {
  # ヘッダー表示
  clear
  echo "========================================="
  echo "   Ably リアルタイムチャット設定"
  echo "========================================="
  echo ""
  print_info "このスクリプトは Ably のリアルタイムチャット設定を行います。"
  print_info "事前に Ably アカウントを作成してください。"
  print_info "https://ably.com/"
  echo ""

  # 前提条件チェック
  echo "----------------------------------------"
  echo "[1/6] 前提条件の確認"
  echo "----------------------------------------"
  check_ably_cli

  echo ""
  echo "----------------------------------------"
  echo "[2/6] Ably ログイン確認"
  echo "----------------------------------------"
  check_ably_login

  # プロジェクト名入力
  echo ""
  echo "----------------------------------------"
  echo "[3/6] プロジェクト設定"
  echo "----------------------------------------"
  input_project_name

  # セットアップ方法選択
  echo ""
  echo "----------------------------------------"
  echo "[4/6] セットアップ方法"
  echo "----------------------------------------"
  select_setup_method

  # アプリ作成/選択
  echo ""
  echo "----------------------------------------"
  echo "[5/6] アプリ設定"
  echo "----------------------------------------"
  if [ "$SETUP_METHOD" = "1" ]; then
    setup_new_apps
  else
    setup_existing_apps
  fi

  # 確認
  confirm_settings

  # 環境変数設定
  echo ""
  echo "----------------------------------------"
  echo "[6/6] 環境変数設定"
  echo "----------------------------------------"
  update_env_files
  setup_vercel_env

  # 完了メッセージ
  show_completion_message
}

# 実行
main "$@"
