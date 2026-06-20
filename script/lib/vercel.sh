#!/bin/bash

# =============================================================================
# Vercel 関連処理
# =============================================================================
#
# このファイルは setup-cloud.sh から source されます
# 単独では実行しないでください
#
# 依存: lib/common.sh
# =============================================================================

# =============================================================================
# 環境変数設定関数
# =============================================================================

# 単一環境に環境変数を設定
set_vercel_env_single() {
  local key=$1
  local value=$2
  local env=$3

  # 値をトリム（改行・空白を除去）
  value=$(printf '%s' "$value" | tr -d '\n' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')

  if [ -z "$value" ]; then
    return
  fi

  # 既存の値を削除（エラーを無視）
  vercel env rm "$key" "$env" -y 2>/dev/null || true

  # 新しい値を設定（printf で改行なし）
  printf '%s' "$value" | vercel env add "$key" "$env" 2>/dev/null && \
    print_success "$key ($env)" || \
    print_warning "$key ($env): 設定に失敗"
}

# preview/development 両方に設定する関数
set_vercel_env_preview_dev() {
  local key=$1
  local value=$2

  # 値をトリム（改行・空白を除去）
  value=$(printf '%s' "$value" | tr -d '\n' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')

  if [ -z "$value" ]; then
    if [ "$DEBUG" = "true" ]; then
      print_warning "[DEBUG] set_vercel_env_preview_dev: value is empty for $key"
    fi
    return
  fi

  if [ "$DEBUG" = "true" ]; then
    print_info "[DEBUG] set_vercel_env_preview_dev: $key=${value:0:30}..."
  fi

  # 既存の値を削除（エラーを無視）
  vercel env rm "$key" preview -y 2>/dev/null || true
  vercel env rm "$key" development -y 2>/dev/null || true

  # preview と development に個別に設定（CLIは複数環境の同時設定をサポートしていない）
  local preview_ok=false
  local dev_ok=false
  local preview_result=""
  local dev_result=""

  preview_result=$(printf '%s' "$value" | vercel env add "$key" preview 2>&1)
  if [ $? -eq 0 ]; then
    preview_ok=true
  elif [ "$DEBUG" = "true" ]; then
    print_warning "[DEBUG] preview add failed: $preview_result"
  fi

  dev_result=$(printf '%s' "$value" | vercel env add "$key" development 2>&1)
  if [ $? -eq 0 ]; then
    dev_ok=true
  elif [ "$DEBUG" = "true" ]; then
    print_warning "[DEBUG] development add failed: $dev_result"
  fi

  if [ "$preview_ok" = true ] && [ "$dev_ok" = true ]; then
    print_success "$key (preview + development)"
  elif [ "$preview_ok" = true ]; then
    print_warning "$key: preview のみ設定（development 失敗）"
  elif [ "$dev_ok" = true ]; then
    print_warning "$key: development のみ設定（preview 失敗）"
  else
    print_warning "$key: 設定に失敗"
  fi
}

# Vercel Project ID を取得
get_vercel_project_id() {
  local project_id=""
  if [ -f ".vercel/project.json" ]; then
    if command -v jq >/dev/null 2>&1; then
      project_id=$(jq -r '.projectId // empty' .vercel/project.json 2>/dev/null)
    else
      project_id=$(grep -o '"projectId"[[:space:]]*:[[:space:]]*"[^"]*"' .vercel/project.json 2>/dev/null | cut -d'"' -f4)
    fi
  fi
  echo "$project_id"
}

# =============================================================================
# セットアップ関数
# =============================================================================

# Vercel ログイン確認
check_vercel_login() {
  if ! vercel whoami >/dev/null 2>&1; then
    print_warning "Vercel にログインしていません"
    echo "ログインを実行します..."
    vercel login
  fi
  print_success "Vercel ログイン済み"
}

# Vercel プロジェクトリンク確認
check_vercel_link() {
  VERCEL_LINKED=false

  # .vercel ディレクトリが存在する場合、プロジェクトが有効か確認
  if [ -d ".vercel" ]; then
    print_info "Vercel プロジェクトの接続を確認中..."
    # vercel env ls で接続確認（プロジェクトが無効なら失敗する）
    if vercel env ls production >/dev/null 2>&1; then
      VERCEL_LINKED=true
      print_success "Vercel プロジェクト接続済み"
    else
      print_warning "Vercel プロジェクトが無効です（削除された可能性があります）"
      print_info "古い設定を削除して再リンクします..."
      rm -rf .vercel
    fi
  fi

  # リンクされていない場合はリンクを実行
  if [ "$VERCEL_LINKED" = false ]; then
    print_warning "Vercel プロジェクトにリンクされていません"
    printf "Vercel プロジェクトを新規作成orリンクしますか？ (Y/n): "
    read DO_LINK
    DO_LINK=${DO_LINK:-y}

    if [ "$DO_LINK" = "y" ] || [ "$DO_LINK" = "Y" ]; then
      if vercel link; then
        VERCEL_LINKED=true
        print_success "Vercel プロジェクトをリンクしました"
      else
        print_error "Vercel プロジェクトのリンクに失敗しました"
        print_info "Vercel 環境変数設定をスキップします"
        return 1
      fi
    else
      print_info "Vercel 環境変数設定をスキップします"
      return 1
    fi
  fi

  return 0
}

# Production 環境変数を設定
setup_production_env() {
  echo ""
  print_info "Production 環境 (main ブランチ) を設定中..."
  set_vercel_env_single "NEXT_PUBLIC_SUPABASE_URL" "$SUPABASE_URL" "production"
  set_vercel_env_single "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY" "$NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY" "production"
  set_vercel_env_single "SUPABASE_SECRET_KEY" "$SUPABASE_SECRET_KEY" "production"

  # POSTGRES_URL / DIRECT_URL はセットアップ時に生成したURLから変換して設定
  # 両方ともトランザクションプーラー (ポート6543 + pgbouncer)
  if [ -n "$PROD_SESSION_URL" ]; then
    PROD_TRANSACTION_URL=$(convert_to_transaction_url "$PROD_SESSION_URL" "$PROJECT_REF")
    print_info "  POSTGRES_URL / DIRECT_URL → トランザクションプーラー (ポート6543)"
    set_vercel_env_single "POSTGRES_URL" "$PROD_TRANSACTION_URL" "production"
    set_vercel_env_single "DIRECT_URL" "$PROD_TRANSACTION_URL" "production"
  else
    print_warning "本番DB URLが未設定です。Vercel Dashboard から手動で POSTGRES_URL / DIRECT_URL を設定してください"
  fi
}

# Preview/Development 環境変数を設定
setup_preview_dev_env() {
  echo ""
  print_info "Preview/Development 環境を設定中..."
  print_info "  ※ Supabase設定は .env.example から、POSTGRES_URL/DIRECT_URL は .env.dev.local から読み込みます"

  if [ -f ".env.example" ]; then
    ENV_SUPABASE_URL=$(get_env_value "NEXT_PUBLIC_SUPABASE_URL")
    ENV_SUPABASE_PUBLISHABLE_KEY=$(get_env_value "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY")
    ENV_SUPABASE_SECRET_KEY=$(get_env_value "SUPABASE_SECRET_KEY")

    set_vercel_env_preview_dev "NEXT_PUBLIC_SUPABASE_URL" "$ENV_SUPABASE_URL"
    set_vercel_env_preview_dev "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY" "$ENV_SUPABASE_PUBLISHABLE_KEY"
    set_vercel_env_preview_dev "SUPABASE_SECRET_KEY" "$ENV_SUPABASE_SECRET_KEY"
  else
    print_warning ".env.example が見つからないため、Supabase設定はスキップ"
  fi

  # POSTGRES_URL / DIRECT_URL は .env.dev.local のダイレクトURLからトランザクションプーラーに変換
  # 両方ともトランザクションプーラー (ポート6543 + pgbouncer)
  if [ -f ".env.dev.local" ]; then
    DEV_ENV_DIRECT_URL=$(get_env_value "POSTGRES_URL" ".env.dev.local")
    # DEV_PROJECT_REF を渡してAPIからpoolerホストを取得
    DEV_ENV_TRANSACTION_URL=$(convert_to_transaction_url "$DEV_ENV_DIRECT_URL" "$DEV_PROJECT_REF")
    print_info "  POSTGRES_URL / DIRECT_URL → トランザクションプーラー (ポート6543)"
    set_vercel_env_preview_dev "POSTGRES_URL" "$DEV_ENV_TRANSACTION_URL"
    set_vercel_env_preview_dev "DIRECT_URL" "$DEV_ENV_TRANSACTION_URL"
  else
    print_warning ".env.dev.local が見つかりません（既存プロジェクト使用時は手動作成が必要）"
  fi
}

# Production Branch を設定
setup_production_branch() {
  echo ""
  print_info "Production Branch を release に設定しますか？"
  print_info "  現在の設定: main (デフォルト) → release に変更"
  printf "設定しますか？ (Y/n): "
  read SETUP_PRODUCTION_BRANCH
  SETUP_PRODUCTION_BRANCH=${SETUP_PRODUCTION_BRANCH:-y}

  if [ "$SETUP_PRODUCTION_BRANCH" = "y" ] || [ "$SETUP_PRODUCTION_BRANCH" = "Y" ]; then
    VERCEL_PROJECT_ID=$(get_vercel_project_id)

    if [ -z "$VERCEL_PROJECT_ID" ]; then
      print_warning "Vercel Project ID が取得できませんでした"
      print_info "手動で設定: Vercel Dashboard > Settings > Git > Production Branch"
    else
      # Vercel Token を取得（環境変数または対話的に）
      if [ -z "$VERCEL_TOKEN" ]; then
        printf "Vercel Token を入力してください（https://vercel.com/account/tokens で取得）: "
        read VERCEL_TOKEN
      fi

      if [ -n "$VERCEL_TOKEN" ]; then
        # REST API で Production Branch を設定
        print_info "Production Branch を release に設定しています..."
        PATCH_RESULT=$(curl -s -X PATCH "https://api.vercel.com/v9/projects/${VERCEL_PROJECT_ID}" \
          -H "Authorization: Bearer ${VERCEL_TOKEN}" \
          -H "Content-Type: application/json" \
          -d '{"productionDeploymentHookId": null, "gitRepository": {"productionBranch": "release"}}' 2>/dev/null)

        # 結果を確認
        if echo "$PATCH_RESULT" | grep -q '"productionBranch"'; then
          ACTUAL_BRANCH=$(echo "$PATCH_RESULT" | grep -o '"productionBranch"[[:space:]]*:[[:space:]]*"[^"]*"' | cut -d'"' -f4)
          if [ "$ACTUAL_BRANCH" = "release" ]; then
            print_success "Production Branch を release に設定しました"
          else
            print_warning "Production Branch の設定結果: $ACTUAL_BRANCH"
          fi
        elif echo "$PATCH_RESULT" | grep -q '"error"'; then
          ERROR_MSG=$(echo "$PATCH_RESULT" | grep -o '"message"[[:space:]]*:[[:space:]]*"[^"]*"' | cut -d'"' -f4)
          print_error "Production Branch 設定に失敗: $ERROR_MSG"
          print_info "手動で設定: Vercel Dashboard > Settings > Git > Production Branch"
        else
          print_warning "Production Branch 設定の結果を確認できませんでした"
          print_info "Vercel Dashboard で確認してください"
        fi
      else
        print_warning "Token が入力されなかったため、Production Branch 設定をスキップ"
        print_info "手動で設定: Vercel Dashboard > Settings > Git > Production Branch"
      fi
    fi
  else
    print_info "Production Branch 設定をスキップしました"
  fi
}

# Preview ドメインを設定
setup_preview_domain() {
  echo ""
  print_info "Preview ドメインを設定しますか？"
  print_info "  ドメイン: dev-${PROJECT_NAME:-$DEFAULT_PROJECT_NAME}.if-tech-system.app"
  print_info "  ブランチ: main (Preview環境)"
  printf "設定しますか？ (y/N): "
  read SETUP_PREVIEW_DOMAIN
  SETUP_PREVIEW_DOMAIN=${SETUP_PREVIEW_DOMAIN:-n}

  if [ "$SETUP_PREVIEW_DOMAIN" = "y" ] || [ "$SETUP_PREVIEW_DOMAIN" = "Y" ]; then
    PREVIEW_DOMAIN="dev-${PROJECT_NAME:-$DEFAULT_PROJECT_NAME}.if-tech-system.app"

    VERCEL_PROJECT_ID=$(get_vercel_project_id)

    if [ -z "$VERCEL_PROJECT_ID" ]; then
      print_warning "Vercel Project ID が取得できませんでした"
    else
      # 1. ドメイン追加
      print_info "ドメインを追加しています: $PREVIEW_DOMAIN"
      vercel domains add "$PREVIEW_DOMAIN" --force 2>/dev/null && \
        print_success "ドメインを追加しました" || \
        print_warning "ドメイン追加に失敗（既に存在する可能性があります）"

      # 2. REST API でブランチ設定
      print_info "main ブランチを紐付けています..."

      # Vercel Token を取得（環境変数または対話的に）
      if [ -z "$VERCEL_TOKEN" ]; then
        printf "Vercel Token を入力してください（https://vercel.com/account/tokens で取得）: "
        read VERCEL_TOKEN
      fi

      if [ -n "$VERCEL_TOKEN" ]; then
        # REST API でドメインにブランチを設定
        PATCH_RESULT=$(curl -s -X PATCH "https://api.vercel.com/v9/projects/${VERCEL_PROJECT_ID}/domains/${PREVIEW_DOMAIN}" \
          -H "Authorization: Bearer ${VERCEL_TOKEN}" \
          -H "Content-Type: application/json" \
          -d '{"gitBranch": "main"}' 2>/dev/null)

        if echo "$PATCH_RESULT" | grep -q '"gitBranch":"main"'; then
          print_success "main ブランチを紐付けました"
        else
          print_warning "ブランチ紐付けに失敗しました"
          echo "  手動で設定: Vercel Dashboard > Domains > $PREVIEW_DOMAIN > Git Branch"
        fi
      else
        print_warning "Token が入力されなかったため、ブランチ設定をスキップ"
        echo "  手動で設定: Vercel Dashboard > Domains > $PREVIEW_DOMAIN > Git Branch"
      fi
    fi
  else
    print_info "Preview ドメイン設定をスキップしました"
  fi
}

# =============================================================================
# DB_ENCRYPTION_KEY 関連
# =============================================================================

# 64文字 hex（256bit / 32バイト）の暗号化キーを生成
generate_encryption_key() {
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
}

# Vercel の指定環境に DB_ENCRYPTION_KEY が既に登録されているかチェック
encryption_key_exists() {
  local env=$1
  vercel env ls "$env" 2>/dev/null | grep -qE "^[[:space:]]*DB_ENCRYPTION_KEY[[:space:]]"
}

# DB_ENCRYPTION_KEY の初期キー生成
# - 既存キーが無ければ自動生成して Vercel に登録
# - 既存キーがあれば何もしない（ローテーションは未対応）
# - dev (preview/development) と prod (production) で別キーを使用
# - 生成したキーは DEV_ENCRYPTION_KEY / PROD_ENCRYPTION_KEY に格納（呼び出し側で表示）
#
# 注意: キーローテーションは実装していません。Middlewareが単一キー方式のため、
#       ローテすると既存暗号化データが復号不可になります。
setup_encryption_key_env() {
  echo ""
  print_info "Prisma フィールド暗号化用 DB_ENCRYPTION_KEY を確認しています..."

  # dev (preview/development)
  if encryption_key_exists "development" || encryption_key_exists "preview"; then
    print_info "  [dev] 既存キーあり → スキップ"
  else
    print_info "  [dev] 既存キーなし → 新規生成します"
    DEV_ENCRYPTION_KEY=$(generate_encryption_key)
    set_vercel_env_preview_dev "DB_ENCRYPTION_KEY" "$DEV_ENCRYPTION_KEY"
  fi

  # prod (production)
  if encryption_key_exists "production"; then
    print_info "  [prod] 既存キーあり → スキップ"
  else
    print_info "  [prod] 既存キーなし → 新規生成します"
    PROD_ENCRYPTION_KEY=$(generate_encryption_key)
    set_vercel_env_single "DB_ENCRYPTION_KEY" "$PROD_ENCRYPTION_KEY" "production"
  fi
}

# =============================================================================
# デプロイ・マイグレーション・シード関数
# =============================================================================

# Vercel にデプロイ
deploy_to_vercel() {
  echo ""
  printf "Vercel にデプロイしますか？ (y/N): "
  read DEPLOY_NOW
  DEPLOY_NOW=${DEPLOY_NOW:-n}

  if [ "$DEPLOY_NOW" = "y" ] || [ "$DEPLOY_NOW" = "Y" ]; then
    echo ""
    print_info "デプロイ先を選択してください:"
    echo "  1) Development (main ブランチ)"
    echo "  2) Production (release ブランチ)"
    echo "  3) 両方"
    printf "選択 (1-3): "
    read DEPLOY_TARGET
    DEPLOY_TARGET=${DEPLOY_TARGET:-1}

    case "$DEPLOY_TARGET" in
      1)
        print_info "Development 環境にデプロイしています..."
        vercel --yes
        ;;
      2)
        print_info "Production 環境にデプロイしています..."
        vercel --prod --yes
        ;;
      3)
        print_info "Development 環境にデプロイしています..."
        vercel --yes
        echo ""
        print_info "Production 環境にデプロイしています..."
        vercel --prod --yes
        ;;
      *)
        print_warning "無効な選択です。デプロイをスキップします。"
        return 1
        ;;
    esac

    echo ""
    print_success "デプロイが完了しました！"

    return 0
  else
    echo ""
    print_info "デプロイコマンド:"
    echo "  Development: vercel"
    echo "  Production:  vercel --prod"
    return 1
  fi
}

# =============================================================================
# メインエントリーポイント
# =============================================================================

# Vercel 環境変数設定の全フロー
setup_vercel() {
  print_info "[5/5] Vercel 環境変数設定"

  check_vercel_login

  if ! check_vercel_link; then
    return 1
  fi

  echo ""
  print_info "環境変数を設定しています..."
  print_info "  main (Production) → Vercel production 環境"
  print_info "  dev (Development) → Vercel preview/development 環境"

  setup_production_env
  setup_preview_dev_env
  setup_encryption_key_env
  setup_production_branch
  setup_preview_domain

  echo ""
  return 0
}
