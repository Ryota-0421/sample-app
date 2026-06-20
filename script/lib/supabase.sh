#!/bin/bash

# =============================================================================
# Supabase 関連処理
# =============================================================================
#
# このファイルは setup-cloud.sh から source されます
# 単独では実行しないでください
#
# 依存: lib/common.sh
# =============================================================================

# =============================================================================
# ヘルパー関数
# =============================================================================

# API KeyからSupabase認証情報を抽出
extract_api_keys() {
  local api_keys=$1
  local prefix=${2:-""}  # "DEV_" などのプレフィックス

  if [ -z "$api_keys" ]; then
    if [ "$DEBUG" = "true" ]; then
      print_warning "[DEBUG] extract_api_keys: api_keys is empty"
    fi
    return 1
  fi

  # publishable key: sb_publishable_ を優先、なければ anon にフォールバック
  local publishable_key=$(echo "$api_keys" | grep "sb_publishable_" | awk -F'|' '{gsub(/^[[:space:]]+|[[:space:]]+$/, "", $2); print $2}')
  if [ -z "$publishable_key" ]; then
    publishable_key=$(echo "$api_keys" | grep "anon" | awk -F'|' '{gsub(/^[[:space:]]+|[[:space:]]+$/, "", $2); print $2}')
  fi

  # secret key: service_role を優先（sb_secret_ はCLIでマスクされるため）
  local secret_key=$(echo "$api_keys" | grep "service_role" | awk -F'|' '{gsub(/^[[:space:]]+|[[:space:]]+$/, "", $2); print $2}')
  if [ -z "$secret_key" ]; then
    secret_key=$(echo "$api_keys" | grep "sb_secret_" | awk -F'|' '{gsub(/^[[:space:]]+|[[:space:]]+$/, "", $2); print $2}')
  fi

  # デバッグ: 抽出結果を表示
  if [ "$DEBUG" = "true" ]; then
    print_info "[DEBUG] extract_api_keys (prefix=$prefix):"
    print_info "[DEBUG]   publishable_key=${publishable_key:0:30}..."
    print_info "[DEBUG]   secret_key=${secret_key:0:30}..."
  fi

  # グローバル変数に設定
  if [ "$prefix" = "DEV_" ]; then
    DEV_SUPABASE_PUBLISHABLE_KEY="$publishable_key"
    DEV_SUPABASE_SECRET_KEY="$secret_key"
  else
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY="$publishable_key"
    SUPABASE_SECRET_KEY="$secret_key"
  fi

  if [ -n "$publishable_key" ] && [ -n "$secret_key" ]; then
    return 0
  else
    if [ "$DEBUG" = "true" ]; then
      print_warning "[DEBUG] extract_api_keys failed: publishable_key=$([ -n \"$publishable_key\" ] && echo 'OK' || echo 'EMPTY'), secret_key=$([ -n \"$secret_key\" ] && echo 'OK' || echo 'EMPTY')"
    fi
    return 1
  fi
}


# =============================================================================
# メイン処理関数
# =============================================================================

# Supabase ログイン確認
check_supabase_login() {
  if ! supabase projects list >/dev/null 2>&1; then
    print_warning "Supabase にログインしていません"
    echo "ログインを実行します..."
    supabase login
  fi
  print_success "Supabase ログイン済み"
}

# Organization ID と プロジェクト名の入力
input_supabase_project_info() {
  # Organization ID
  echo ""
  print_info "利用可能な Organization:"
  supabase orgs list 2>/dev/null || echo "  (組織一覧の取得に失敗)"
  echo ""
  printf "Organization ID を入力してください (デフォルト: uwrvkyeltfwaxewyshob): "
  read SUPABASE_ORG_ID
  SUPABASE_ORG_ID=${SUPABASE_ORG_ID:-uwrvkyeltfwaxewyshob}

  # プロジェクト名
  DEFAULT_PROJECT_NAME=$(basename "$(git rev-parse --show-toplevel 2>/dev/null)" 2>/dev/null || echo "my-project")
  printf "プロジェクト名を入力してください (デフォルト: $DEFAULT_PROJECT_NAME): "
  read PROJECT_NAME
  PROJECT_NAME=${PROJECT_NAME:-$DEFAULT_PROJECT_NAME}

  # Supabase プロジェクト名
  SUPABASE_PROJECT_NAME="$PROJECT_NAME"
}

# 本番用プロジェクトを作成または取得
setup_production_project() {
  # DBパスワード生成
  DB_PASSWORD=$(generate_password)
  print_success "DBパスワードを生成しました"

  # プロジェクト作成
  echo ""
  print_info "Supabase プロジェクトを確認しています..."
  print_info "  プロジェクト名: $SUPABASE_PROJECT_NAME"
  print_info "  リージョン: ap-northeast-1 (Tokyo)"

  # 既存プロジェクトを確認（dev-を含まない完全一致を優先）
  # 1. まず完全一致を試す（プロジェクト名の前後に | がある）
  EXISTING_PROJECT_REF=$(supabase projects list 2>/dev/null | grep -E "\|[[:space:]]*${SUPABASE_PROJECT_NAME}[[:space:]]*\|" | grep -v "dev-" | awk -F'|' '{gsub(/^[[:space:]]+|[[:space:]]+$/, "", $3); print $3}' | head -1)
  # 2. 見つからなければ部分一致（dev-を除外）
  if [ -z "$EXISTING_PROJECT_REF" ]; then
    EXISTING_PROJECT_REF=$(supabase projects list 2>/dev/null | grep "$SUPABASE_PROJECT_NAME" | grep -v "dev-" | awk -F'|' '{gsub(/^[[:space:]]+|[[:space:]]+$/, "", $3); print $3}' | head -1)
  fi

  if [ -n "$EXISTING_PROJECT_REF" ]; then
    print_success "既存のプロジェクトが見つかりました: $SUPABASE_PROJECT_NAME"
    PROJECT_REF="$EXISTING_PROJECT_REF"
    # 既存プロジェクトの場合、DBパスワードは取得できないのでクリア
    DB_PASSWORD=""
  else
    print_info "新規プロジェクトを作成しています..."
    print_info "  ※ リージョン選択画面が表示されます。ap-northeast-1 (Tokyo) を選択してください"
    echo ""

    # 対話的UIを表示するため、直接実行（出力キャプチャなし）
    if supabase projects create "$SUPABASE_PROJECT_NAME" \
      --org-id "$SUPABASE_ORG_ID" \
      --db-password "$DB_PASSWORD"; then
      print_success "プロジェクトを作成しました"
      # プロジェクトリストから新規作成されたプロジェクトのIDを取得（dev-を除外）
      sleep 3
      PROJECT_REF=$(supabase projects list 2>/dev/null | grep "$SUPABASE_PROJECT_NAME" | grep -v "dev-" | awk -F'|' '{gsub(/^[[:space:]]+|[[:space:]]+$/, "", $3); print $3}' | head -1)
    else
      # エラーの場合、既存プロジェクトを確認（dev-を除外）
      sleep 2
      PROJECT_REF=$(supabase projects list 2>/dev/null | grep "$SUPABASE_PROJECT_NAME" | grep -v "dev-" | awk -F'|' '{gsub(/^[[:space:]]+|[[:space:]]+$/, "", $3); print $3}' | head -1)
      if [ -n "$PROJECT_REF" ]; then
        print_warning "プロジェクトは既に存在します。既存のプロジェクトを使用します。"
        DB_PASSWORD=""
      else
        print_error "プロジェクト作成に失敗しました"
        exit 1
      fi
    fi

    # プロジェクト参照IDを再確認（dev-を除外）
    if [ -z "$PROJECT_REF" ]; then
      sleep 3
      PROJECT_REF=$(supabase projects list 2>/dev/null | grep "$SUPABASE_PROJECT_NAME" | grep -v "dev-" | awk -F'|' '{gsub(/^[[:space:]]+|[[:space:]]+$/, "", $3); print $3}' | head -1)
    fi
  fi

  if [ -z "$PROJECT_REF" ]; then
    print_error "プロジェクト参照IDの取得に失敗しました"
    print_info "手動で確認してください: supabase projects list"
    exit 1
  fi

  print_success "プロジェクト参照ID: $PROJECT_REF"

  # API Key 取得（リトライ付き）
  echo ""
  print_info "API Key を取得しています..."

  API_KEYS=$(get_api_keys_with_retry "$PROJECT_REF") || {
    print_error "API Key の取得に失敗しました"
    print_info "Supabase Dashboard から手動で取得してください:"
    echo "  https://supabase.com/dashboard/project/${PROJECT_REF}/settings/api"
    API_KEYS=""
  }

  if [ -n "$API_KEYS" ]; then
    if extract_api_keys "$API_KEYS"; then
      SUPABASE_URL="https://${PROJECT_REF}.supabase.co"
      # APIからPoolerホストを取得
      local prod_pooler_host=$(get_pooler_host "$PROJECT_REF")
      # DB接続URL生成（Transaction Pooler）
      POSTGRES_URL="postgresql://postgres.${PROJECT_REF}:${DB_PASSWORD}@${prod_pooler_host}:6543/postgres?pgbouncer=true&connection_limit=5"
      print_success "API Key を取得しました (main ブランチ/Production)"
      if [ "$DEBUG" = "true" ]; then
        print_info "[DEBUG] Pooler host: $prod_pooler_host"
      fi
    else
      print_warning "API Key の抽出に失敗しました。出力形式を確認してください。"
      echo "取得した出力:"
      echo "$API_KEYS"
    fi

    # 本番DB接続情報はVercel環境変数で管理（ローカルにファイルを置かない）
    print_info "本番環境の POSTGRES_URL / DIRECT_URL は Vercel 環境変数で設定済みです"
  fi
}

# 開発用プロジェクトを作成または取得
setup_development_project() {
  echo ""
  print_info "Supabase 開発用プロジェクトを確認しています..."
  print_info "  プロジェクト構成: ${PROJECT_NAME} (Production) / dev-${PROJECT_NAME} (Development)"

  DEV_PROJECT_NAME="dev-${PROJECT_NAME}"

  # 既存の開発用プロジェクトをチェック
  EXISTING_DEV_PROJECT_REF=$(supabase projects list 2>/dev/null | grep "$DEV_PROJECT_NAME" | awk -F'|' '{gsub(/^[[:space:]]+|[[:space:]]+$/, "", $3); print $3}')

  if [ -n "$EXISTING_DEV_PROJECT_REF" ]; then
    print_success "開発用プロジェクトは既に存在します: $DEV_PROJECT_NAME"
    DEV_PROJECT_REF="$EXISTING_DEV_PROJECT_REF"

    # 既存プロジェクトの API Key を取得（リトライ付き）
    print_info "開発用プロジェクトの API Key を取得しています..."
    DEV_API_KEYS=$(get_api_keys_with_retry "$DEV_PROJECT_REF") || true
    if [ -n "$DEV_API_KEYS" ]; then
      if extract_api_keys "$DEV_API_KEYS" "DEV_"; then
        DEV_SUPABASE_URL="https://${DEV_PROJECT_REF}.supabase.co"
        print_success "開発用プロジェクトの API Key を取得しました"
      fi
    else
      print_warning "開発用プロジェクトの API Key 取得に失敗しました"
      print_info "手動で取得: https://supabase.com/dashboard/project/${DEV_PROJECT_REF}/settings/api"
    fi
  else
    printf "Supabase 開発用プロジェクト (dev-%s) を作成しますか？ (Y/n): " "$PROJECT_NAME"
    read CREATE_SUPABASE_DEV
    CREATE_SUPABASE_DEV=${CREATE_SUPABASE_DEV:-y}

    if [ "$CREATE_SUPABASE_DEV" = "y" ] || [ "$CREATE_SUPABASE_DEV" = "Y" ]; then
      # 開発用プロジェクトのDBパスワード生成
      DEV_DB_PASSWORD=$(generate_password)
      print_success "開発用DBパスワードを生成しました"

      print_info "開発用プロジェクトを作成しています: $DEV_PROJECT_NAME"
      print_info "  ※ リージョン選択画面が表示されます。ap-northeast-1 (Tokyo) を選択してください"
      echo ""

      # 対話的UIを表示するため、直接実行（出力キャプチャなし）
      if supabase projects create "$DEV_PROJECT_NAME" \
        --org-id "$SUPABASE_ORG_ID" \
        --db-password "$DEV_DB_PASSWORD"; then
        print_success "開発用プロジェクトを作成しました"
        # プロジェクトリストから新規作成されたプロジェクトのIDを取得
        sleep 3
        DEV_PROJECT_REF=$(supabase projects list 2>/dev/null | grep "$DEV_PROJECT_NAME" | awk -F'|' '{gsub(/^[[:space:]]+|[[:space:]]+$/, "", $3); print $3}' | head -1)
      else
        # エラーの場合、既存プロジェクトを確認
        sleep 2
        DEV_PROJECT_REF=$(supabase projects list 2>/dev/null | grep "$DEV_PROJECT_NAME" | awk -F'|' '{gsub(/^[[:space:]]+|[[:space:]]+$/, "", $3); print $3}' | head -1)
        if [ -n "$DEV_PROJECT_REF" ]; then
          print_warning "プロジェクトは既に存在します。既存のプロジェクトを使用します。"
          DEV_DB_PASSWORD=""
        else
          print_error "開発用プロジェクト作成に失敗しました"
        fi
      fi

      # プロジェクト参照IDを再確認
      if [ -z "$DEV_PROJECT_REF" ]; then
        sleep 3
        DEV_PROJECT_REF=$(supabase projects list 2>/dev/null | grep "$DEV_PROJECT_NAME" | awk -F'|' '{gsub(/^[[:space:]]+|[[:space:]]+$/, "", $3); print $3}' | head -1)
      fi

      if [ -n "$DEV_PROJECT_REF" ]; then
        print_success "開発用プロジェクトを作成しました: $DEV_PROJECT_NAME"
        print_success "開発用プロジェクト参照ID: $DEV_PROJECT_REF"

        # 開発用プロジェクトの API Key を取得（リトライ付き）
        print_info "開発用プロジェクトの API Key を取得しています..."
        DEV_API_KEYS=$(get_api_keys_with_retry "$DEV_PROJECT_REF") || true
        if [ -n "$DEV_API_KEYS" ]; then
          if extract_api_keys "$DEV_API_KEYS" "DEV_"; then
            DEV_SUPABASE_URL="https://${DEV_PROJECT_REF}.supabase.co"
            # APIからPoolerホストを取得
            local dev_pooler_host=$(get_pooler_host "$DEV_PROJECT_REF")
            DEV_POSTGRES_URL="postgresql://postgres.${DEV_PROJECT_REF}:${DEV_DB_PASSWORD}@${dev_pooler_host}:6543/postgres?pgbouncer=true&connection_limit=5"
            print_success "開発用プロジェクトの API Key を取得しました"
            if [ "$DEBUG" = "true" ]; then
              print_info "[DEBUG] Dev Pooler host: $dev_pooler_host"
            fi

            # .env.dev.local を自動生成（DBパスワードがある場合のみ）
            # セッションプーラーURLを生成（POSTGRES_URLとDIRECT_URLに同じ値を設定）
            if [ -n "$DEV_DB_PASSWORD" ] && [ -n "$DEV_PROJECT_REF" ]; then
              local dev_pooler_host=$(get_pooler_host "$DEV_PROJECT_REF")
              DEV_SESSION_URL="postgresql://postgres.${DEV_PROJECT_REF}:${DEV_DB_PASSWORD}@${dev_pooler_host}:5432/postgres"
              echo "POSTGRES_URL=\"$DEV_SESSION_URL\"" > .env.dev.local
              echo "DIRECT_URL=\"$DEV_SESSION_URL\"" >> .env.dev.local
              print_success ".env.dev.local を自動生成しました（セッションプーラー）"
            fi
          fi
        else
          print_warning "開発用プロジェクトの API Key 取得に失敗しました"
          print_info "手動で取得: https://supabase.com/dashboard/project/${DEV_PROJECT_REF}/settings/api"
        fi
      fi
    else
      print_info "Supabase 開発用プロジェクトの作成をスキップしました"
    fi
  fi
}

# 指定ファイルの環境変数を更新する汎用関数
update_env_file() {
  local file=$1
  local key=$2
  local value=$3

  if [ -z "$value" ]; then
    return
  fi

  if [ ! -f "$file" ]; then
    return
  fi

  # sedを使って既存の行を置換、なければ追加
  if grep -q "^${key}=" "$file"; then
    # macOS と Linux 両対応
    sed -i.bak "s|^${key}=.*|${key}=${value}|" "$file" && rm -f "${file}.bak"
  else
    echo "${key}=${value}" >> "$file"
  fi
}

# .env ファイルを更新
update_env_files() {
  if [ -z "$DEV_SUPABASE_URL" ]; then
    return
  fi

  # 1. .env.example は自動更新（git管理用）
  if [ -f ".env.example" ]; then
    print_info ".env.example を自動更新しています..."
    update_env_file ".env.example" "NEXT_PUBLIC_SUPABASE_URL" "$DEV_SUPABASE_URL"
    update_env_file ".env.example" "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY" "$DEV_SUPABASE_PUBLISHABLE_KEY"
    update_env_file ".env.example" "SUPABASE_SECRET_KEY" "$DEV_SUPABASE_SECRET_KEY"
    print_success ".env.example を更新しました"
  fi

  # native/.env.example も自動更新
  if [ -f "native/.env.example" ]; then
    print_info "native/.env.example を自動更新しています..."
    update_env_file "native/.env.example" "EXPO_PUBLIC_SUPABASE_URL" "$DEV_SUPABASE_URL"
    update_env_file "native/.env.example" "EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY" "$DEV_SUPABASE_PUBLISHABLE_KEY"
    print_success "native/.env.example を更新しました"
  fi

  # 2. .env は確認後に更新（ローカル環境用）
  echo ""
  print_info ".env ファイルの Supabase 設定を更新しますか？"
  print_info "  対象ファイル: .env, native/.env"
  print_info "  更新内容:"
  echo "    NEXT_PUBLIC_SUPABASE_URL=$DEV_SUPABASE_URL"
  echo "    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=${DEV_SUPABASE_PUBLISHABLE_KEY:0:30}..."
  echo "    SUPABASE_SECRET_KEY=${DEV_SUPABASE_SECRET_KEY:0:30}..."
  printf "更新しますか？ (Y/n): "
  read UPDATE_ENV_FILES
  UPDATE_ENV_FILES=${UPDATE_ENV_FILES:-y}

  if [ "$UPDATE_ENV_FILES" != "y" ] && [ "$UPDATE_ENV_FILES" != "Y" ]; then
    print_info ".env ファイルの更新をスキップしました"
    return
  fi

  # .env を更新
  if [ -f ".env" ]; then
    print_info ".env を更新しています..."
    update_env_file ".env" "NEXT_PUBLIC_SUPABASE_URL" "$DEV_SUPABASE_URL"
    update_env_file ".env" "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY" "$DEV_SUPABASE_PUBLISHABLE_KEY"
    update_env_file ".env" "SUPABASE_SECRET_KEY" "$DEV_SUPABASE_SECRET_KEY"
    print_success ".env を更新しました"
  else
    print_warning ".env ファイルが見つかりません（.env.example をコピーしてください）"
  fi

  # native/.env も更新
  if [ -f "native/.env" ]; then
    print_info "native/.env を更新しています..."
    update_env_file "native/.env" "EXPO_PUBLIC_SUPABASE_URL" "$DEV_SUPABASE_URL"
    update_env_file "native/.env" "EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY" "$DEV_SUPABASE_PUBLISHABLE_KEY"
    print_success "native/.env を更新しました"
  else
    print_warning "native/.env ファイルが見つかりません"
  fi
}

# =============================================================================
# 既存プロジェクト選択フロー
# =============================================================================

# 既存の本番用プロジェクトを選択
select_existing_production_project() {
  print_info "【本番用プロジェクト (Production)】"

  # プロジェクト一覧を取得してデフォルト値を設定
  DEFAULT_PROJECT_NAME=$(basename "$(git rev-parse --show-toplevel 2>/dev/null)" 2>/dev/null || echo "")
  DEFAULT_PROJECT_REF=""

  if [ -n "$DEFAULT_PROJECT_NAME" ]; then
    # dev-を含まないプロジェクトを優先
    DEFAULT_PROJECT_REF=$(supabase projects list 2>/dev/null | grep -v "dev-" | grep "$DEFAULT_PROJECT_NAME" | awk -F'|' '{gsub(/^[[:space:]]+|[[:space:]]+$/, "", $3); print $3}' | head -1)
  fi

  if [ -n "$DEFAULT_PROJECT_REF" ]; then
    printf "本番用プロジェクト参照ID (デフォルト: $DEFAULT_PROJECT_REF): "
    read INPUT_PROJECT_REF
    PROJECT_REF=${INPUT_PROJECT_REF:-$DEFAULT_PROJECT_REF}
  else
    printf "本番用プロジェクト参照ID (例: abcdefghijklmnopqrst): "
    read PROJECT_REF
  fi

  # 本番用PROJECT_REFが設定されたらAPI Keyを自動取得
  if [ -n "$PROJECT_REF" ]; then
    print_info "本番用プロジェクトの API Key を取得しています..."
    API_KEYS=$(get_api_keys_with_retry "$PROJECT_REF") || true

    if [ -n "$API_KEYS" ]; then
      if extract_api_keys "$API_KEYS"; then
        SUPABASE_URL="https://${PROJECT_REF}.supabase.co"
        print_success "本番用プロジェクトの API Key を取得しました"
      fi
    else
      print_error "API Key の取得に失敗しました"
      print_info "Supabase Dashboard から手動で取得してください:"
      echo "  https://supabase.com/dashboard/project/${PROJECT_REF}/settings/api"
      printf "NEXT_PUBLIC_SUPABASE_URL (デフォルト: https://${PROJECT_REF}.supabase.co): "
      read INPUT_SUPABASE_URL
      SUPABASE_URL=${INPUT_SUPABASE_URL:-"https://${PROJECT_REF}.supabase.co"}

      printf "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY: "
      read NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY

      printf "SUPABASE_SECRET_KEY: "
      read SUPABASE_SECRET_KEY
    fi

    echo ""
    print_info "本番用 POSTGRES_URL (Transaction Pooler) を取得してください:"
    echo "  https://supabase.com/dashboard/project/${PROJECT_REF}/settings/database"
    echo "  → Connection string > Transaction pooler をコピー"
    printf "本番用 POSTGRES_URL: "
    read POSTGRES_URL
  fi
}

# 既存の開発用プロジェクトを選択
select_existing_development_project() {
  echo ""
  print_info "【開発用プロジェクト (Development / Preview)】"

  # dev-を含むプロジェクトをデフォルトに設定
  DEFAULT_DEV_PROJECT_REF=""
  if [ -n "$DEFAULT_PROJECT_NAME" ]; then
    DEFAULT_DEV_PROJECT_REF=$(supabase projects list 2>/dev/null | grep "dev-" | grep "$DEFAULT_PROJECT_NAME" | awk -F'|' '{gsub(/^[[:space:]]+|[[:space:]]+$/, "", $3); print $3}' | head -1)
  fi

  if [ -n "$DEFAULT_DEV_PROJECT_REF" ]; then
    printf "開発用プロジェクト参照ID (デフォルト: $DEFAULT_DEV_PROJECT_REF): "
    read INPUT_DEV_PROJECT_REF
    DEV_PROJECT_REF=${INPUT_DEV_PROJECT_REF:-$DEFAULT_DEV_PROJECT_REF}
  else
    printf "開発用プロジェクト参照ID (スキップ: 空Enter): "
    read DEV_PROJECT_REF
  fi

  # 開発用PROJECT_REFが設定されたらAPI Keyを自動取得
  if [ -n "$DEV_PROJECT_REF" ]; then
    print_info "開発用プロジェクトの API Key を取得しています..."
    DEV_API_KEYS=$(get_api_keys_with_retry "$DEV_PROJECT_REF") || true

    if [ -n "$DEV_API_KEYS" ]; then
      if extract_api_keys "$DEV_API_KEYS" "DEV_"; then
        DEV_SUPABASE_URL="https://${DEV_PROJECT_REF}.supabase.co"
        print_success "開発用プロジェクトの API Key を取得しました"
      fi
    else
      print_error "API Key の取得に失敗しました"
      print_info "Supabase Dashboard から手動で取得してください:"
      echo "  https://supabase.com/dashboard/project/${DEV_PROJECT_REF}/settings/api"
      printf "開発用 NEXT_PUBLIC_SUPABASE_URL (デフォルト: https://${DEV_PROJECT_REF}.supabase.co): "
      read INPUT_DEV_SUPABASE_URL
      DEV_SUPABASE_URL=${INPUT_DEV_SUPABASE_URL:-"https://${DEV_PROJECT_REF}.supabase.co"}

      printf "開発用 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY: "
      read DEV_SUPABASE_PUBLISHABLE_KEY

      printf "開発用 SUPABASE_SECRET_KEY: "
      read DEV_SUPABASE_SECRET_KEY
    fi

    echo ""
    print_info "開発用 POSTGRES_URL (Transaction Pooler) を取得してください:"
    echo "  https://supabase.com/dashboard/project/${DEV_PROJECT_REF}/settings/database"
    echo "  → Connection string > Transaction pooler をコピー"
    printf "開発用 POSTGRES_URL: "
    read DEV_POSTGRES_URL

    # .env ファイルを更新
    update_env_files
  else
    print_info "開発用プロジェクトの設定をスキップしました"
  fi
}

# =============================================================================
# メインエントリーポイント
# =============================================================================

# 新規プロジェクト作成フロー
setup_supabase_new() {
  print_info "[4/5] Supabase プロジェクト作成"

  check_supabase_login
  input_supabase_project_info
  setup_production_project
  setup_development_project
  update_env_files

  echo ""
}

# 既存プロジェクト選択フロー
setup_supabase_existing() {
  print_info "[4/5] 既存 Supabase プロジェクト情報の入力"

  check_supabase_login

  echo ""
  print_info "利用可能なプロジェクト:"
  supabase projects list 2>/dev/null | awk -F'|' '{print $1 "|" $2 "|" $3 "|" $4}' || echo "  (プロジェクト一覧の取得に失敗)"
  echo ""

  select_existing_production_project
  select_existing_development_project

  echo ""
}

# =============================================================================
# マイグレーション・シード関数
# =============================================================================

# マイグレーション実行プロンプト
run_migration_prompt() {
  echo ""
  printf "データベースにマイグレーションを実行しますか？ (y/N): "
  read RUN_MIGRATION
  RUN_MIGRATION=${RUN_MIGRATION:-n}

  if [ "$RUN_MIGRATION" = "y" ] || [ "$RUN_MIGRATION" = "Y" ]; then
    echo ""
    print_info "マイグレーション対象を選択してください:"
    echo "  1) Development 環境のみ"
    echo "  2) Production 環境のみ"
    echo "  3) 両方"
    printf "選択 (1-3): "
    read MIGRATION_TARGET
    MIGRATION_TARGET=${MIGRATION_TARGET:-1}

    case "$MIGRATION_TARGET" in
      1)
        run_migration_development
        ;;
      2)
        run_migration_production
        ;;
      3)
        run_migration_development
        echo ""
        run_migration_production
        ;;
      *)
        print_warning "無効な選択です。マイグレーションをスキップします。"
        ;;
    esac
  fi
}

# Supabaseプロジェクトの準備完了を待機（APIポーリング）
# 引数: project_ref, max_retries (オプション、デフォルト6 = 約30秒待機)
wait_for_project_ready() {
  local project_ref=$1
  local max_retries=${2:-6}
  local retry_count=0
  local wait_time=5
  local access_token=$(get_supabase_access_token)

  if [ -z "$access_token" ] || [ -z "$project_ref" ]; then
    print_warning "プロジェクト状態確認をスキップ（アクセストークンまたはproject_refなし）"
    return 0
  fi

  print_info "プロジェクトの準備完了を待機しています..."
  print_info "  ※ 通常30秒程度で完了します"

  while [ $retry_count -lt $max_retries ]; do
    # Supabase Management APIでプロジェクト状態を確認
    local response=$(curl -s -H "Authorization: Bearer ${access_token}" \
      "https://api.supabase.com/v1/projects/${project_ref}" 2>/dev/null)

    local status=$(echo "$response" | grep -o '"status":"[^"]*"' | cut -d'"' -f4)

    if [ "$DEBUG" = "true" ]; then
      print_info "[DEBUG] Project status: $status"
    fi

    # ACTIVE_HEALTHY = 準備完了
    if [ "$status" = "ACTIVE_HEALTHY" ]; then
      print_success "プロジェクト準備完了 (status: $status)"
      return 0
    fi

    # COMING_UP = 起動中
    if [ "$status" = "COMING_UP" ] || [ "$status" = "RESTORING" ]; then
      retry_count=$((retry_count + 1))
      if [ $retry_count -lt $max_retries ]; then
        print_info "  プロジェクト起動中... ($retry_count/$max_retries) ${wait_time}秒後に再確認"
        sleep $wait_time
      fi
      continue
    fi

    # その他のステータス（エラーなど）
    if [ -n "$status" ]; then
      print_warning "プロジェクトステータス: $status"
      # エラーステータスでなければ続行を試みる
      if [ "$status" != "INACTIVE" ] && [ "$status" != "PAUSED" ]; then
        return 0
      fi
    fi

    retry_count=$((retry_count + 1))
    if [ $retry_count -lt $max_retries ]; then
      print_info "  状態確認中... ($retry_count/$max_retries) ${wait_time}秒後にリトライ"
      sleep $wait_time
    fi
  done

  print_warning "プロジェクト準備待機タイムアウト（後で手動でマイグレーションを実行してください）"
  return 1
}

# Development 環境にマイグレーション実行
run_migration_development() {
  if [ -f ".env.dev.local" ]; then
    print_info "Development 環境にマイグレーションを実行しています..."
    DEV_MIGRATE_URL=$(grep "^POSTGRES_URL=" .env.dev.local 2>/dev/null | cut -d'=' -f2- | tr -d '"')
    if [ -n "$DEV_MIGRATE_URL" ]; then
      # プロジェクト準備完了を待機（DEV_PROJECT_REFがあれば）
      if [ -n "$DEV_PROJECT_REF" ]; then
        wait_for_project_ready "$DEV_PROJECT_REF"
      fi
      POSTGRES_URL="$DEV_MIGRATE_URL" bun run db:migrate && \
        print_success "Development マイグレーション完了" || \
        print_warning "Development マイグレーション失敗"
    else
      print_warning ".env.dev.local に POSTGRES_URL がありません"
    fi
  else
    print_warning ".env.dev.local が見つかりません"
  fi
}

# Production 環境にマイグレーション実行
run_migration_production() {
  print_info "Production 環境のマイグレーションは Vercel 経由で実行してください"
  print_info "  bun run db:migration:prod は廃止されました（本番DB接続情報をローカルに置かないため）"
  print_info "  Vercel Dashboard または CI/CD パイプラインからマイグレーションを実行してください"
}

# シードデータ投入プロンプト
run_seed_prompt() {
  echo ""
  printf "データベースにシードデータを投入しますか？ (y/N): "
  read RUN_SEED
  RUN_SEED=${RUN_SEED:-n}

  if [ "$RUN_SEED" = "y" ] || [ "$RUN_SEED" = "Y" ]; then
    echo ""
    print_info "シード対象を選択してください:"
    echo "  1) Development 環境のみ"
    echo "  2) Production 環境のみ"
    echo "  3) 両方"
    printf "選択 (1-3): "
    read SEED_TARGET
    SEED_TARGET=${SEED_TARGET:-1}

    case "$SEED_TARGET" in
      1)
        run_seed_development
        ;;
      2)
        run_seed_production
        ;;
      3)
        run_seed_development
        echo ""
        run_seed_production
        ;;
      *)
        print_warning "無効な選択です。シードをスキップします。"
        ;;
    esac
  fi
}

# Development 環境にシード投入
run_seed_development() {
  if [ -f ".env.dev.local" ]; then
    print_info "Development 環境にシードを投入しています..."
    bun run db:migration-seed:dev && \
      print_success "Development シード完了" || \
      print_warning "Development シード失敗"
  else
    print_warning ".env.dev.local が見つかりません"
  fi
}

# Production 環境にシード投入
run_seed_production() {
  print_info "Production 環境のシード投入は Vercel 経由で実行してください"
  print_info "  本番DB接続情報をローカルに置かないため、ローカルからの直接実行は廃止されました"
}
