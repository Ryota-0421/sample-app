#!/bin/bash

# =============================================================================
# クラウド環境セットアップスクリプト
# =============================================================================
#
# 機能:
#   - Supabase プロジェクト作成（本番用 + 開発用別プロジェクト）
#   - Vercel（Production・Development・Preview）とローカル（.env.example）の環境変数設定
#   - Vercelの一部設定（Region/Domain）
#
# Supabase プロジェクト構成:
#   - {pjName}: 本番用プロジェクト
#   - dev-{pjName}: 開発用プロジェクト（別プロジェクトとして作成）
#
# 使い方:
#   bun run setup:cloud
#
# 詳細: docs/setup/cloud-setup.md
# =============================================================================

# # 仕様
# ## 環境変数の管理
#  - localの.env.dev.local を自動更新
#  - .env.example, native/.env.example → 自動更新（git管理用）
#  - .env, native/.env → 確認後に更新（ローカル環境用）
# ## DBのURLの形式
# - トランザクションプーラー: postgresql://postgres.xxx:password@aws-X-ap-northeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=5
# - セッションプーラー: postgresql://postgres.xxx:password@aws-X-ap-northeast-1.pooler.supabase.com:5432/postgres
# - ※ aws-X は Supabase Management API から自動取得。取得できない場合は既存.envから検出、またはデフォルト値を使用
#
# 1. localの.env.dev.local を自動生成する
#   - セッションプーラーに変換して、POSTGRES_URLとDIRECT_URL同じ値を設定する
# ※ .env.prod.local は使用しない（本番DB接続情報はVercel環境変数で管理）
# 2. POSTGRES_URL と DIRECT_URL は両方ともトランザクションプーラーに変換してVercelに設定する
# 

set -e

# デバッグモード（DEBUG=true bun run setup:cloud で有効化）
DEBUG=${DEBUG:-false}

# スクリプトのディレクトリを取得
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# ライブラリを読み込み
source "$SCRIPT_DIR/lib/common.sh"
source "$SCRIPT_DIR/lib/supabase.sh"
source "$SCRIPT_DIR/lib/vercel.sh"

# デバッグモードの表示
if [ "$DEBUG" = "true" ]; then
  echo ""
  print_warning "=== デバッグモード有効 ==="
  echo ""
fi

# =============================================================================
# グローバル変数の初期化
# =============================================================================

# Supabase関連
PROJECT_REF=""
DEV_PROJECT_REF=""
PROJECT_NAME=""
SUPABASE_PROJECT_NAME=""
SUPABASE_ORG_ID=""
DB_PASSWORD=""
DEV_DB_PASSWORD=""
SUPABASE_URL=""
DEV_SUPABASE_URL=""
SUPABASE_SECRET_KEY=""
DEV_SUPABASE_SECRET_KEY=""
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=""
DEV_SUPABASE_PUBLISHABLE_KEY=""

# Vercel関連
VERCEL_PROJECT_NAME=""
VERCEL_PROJECT_ID=""
VERCEL_ORG_NAME=""
VERCEL_ORG_ID=""
VERCEL_TOKEN=""
VERCEL_LINKED=false

# セットアップ設定
SETUP_TARGET=""
SETUP_PRODUCTION_BRANCH=""
SETUP_PREVIEW_DOMAIN=""

# DB暗号化キー（setup_encryption_key_env で設定される）
DEV_ENCRYPTION_KEY=""
PROD_ENCRYPTION_KEY=""

# =============================================================================
# ヘッダー表示
# =============================================================================
clear
echo "========================================="
echo "   クラウド環境セットアップ"
echo "========================================="
echo ""

# =============================================================================
# 1. 前提条件チェック
# =============================================================================
print_info "[1/5] 前提条件の確認"

# supabase CLI チェック
if ! command -v supabase >/dev/null 2>&1; then
  print_error "supabase CLI がインストールされていません"
  echo "  インストール: brew install supabase/tap/supabase"
  exit 1
fi
SUPABASE_VERSION=$(supabase --version 2>/dev/null | head -1)
print_success "supabase CLI ($SUPABASE_VERSION)"

# vercel CLI チェック
if ! command -v vercel >/dev/null 2>&1; then
  print_error "vercel CLI がインストールされていません"
  echo "  インストール: bun add -g vercel"
  exit 1
fi
VERCEL_VERSION=$(vercel --version 2>/dev/null | head -1)
print_success "vercel CLI ($VERCEL_VERSION)"

# jq チェック
if ! command -v jq >/dev/null 2>&1; then
  print_error "jq がインストールされていません"
  echo "  インストール: brew install jq"
  exit 1
fi
JQ_VERSION=$(jq --version 2>/dev/null)
print_success "jq ($JQ_VERSION)"

echo ""

# =============================================================================
# 2. セットアップ対象の選択
# =============================================================================
print_info "[2/5] セットアップ対象の選択"

printf "Supabaseプロジェクトの設定方法を選択してください:\n"
printf "  1) 新規Supabaseプロジェクトを作成\n"
printf "  2) 既存Supabaseプロジェクトを使用\n"
printf "選択 (1/2, デフォルト: 1): "
read SETUP_TARGET
SETUP_TARGET=${SETUP_TARGET:-1}
# 後方互換性のため、旧選択肢3は1として扱う
if [ "$SETUP_TARGET" = "3" ]; then
  SETUP_TARGET="1"
fi

echo ""

# =============================================================================
# 3. release ブランチ作成
# =============================================================================
print_info "[3/5] release ブランチの確認"
print_info "  ブランチ構成: release (Production) / main (Preview/Development)"

if git rev-parse --verify release >/dev/null 2>&1; then
  print_success "release ブランチは既に存在します"
else
  printf "release ブランチを作成しますか？（Vercel本番環境で必要） (Y/n): "
  read CREATE_RELEASE
  CREATE_RELEASE=${CREATE_RELEASE:-y}

  if [ "$CREATE_RELEASE" = "y" ] || [ "$CREATE_RELEASE" = "Y" ]; then
    git checkout -b release
    print_success "release ブランチを作成しました"

    printf "release ブランチをリモートに push しますか？ (Y/n): "
    read PUSH_RELEASE
    PUSH_RELEASE=${PUSH_RELEASE:-y}

    if [ "$PUSH_RELEASE" = "y" ] || [ "$PUSH_RELEASE" = "Y" ]; then
      git push -u origin release
      print_success "release ブランチをリモートに push しました"
    fi

    # main ブランチに戻る
    git checkout main
    print_success "main ブランチに戻りました"
  else
    print_info "release ブランチの作成をスキップしました"
    print_warning "Vercel 本番環境の設定時に release ブランチが必要です"
  fi
fi

echo ""

# =============================================================================
# 4. Supabase セットアップ
# =============================================================================
if [ "$SETUP_TARGET" = "1" ]; then
  setup_supabase_new
else
  setup_supabase_existing
fi

# =============================================================================
# 4.5 マイグレーション・シード実行
# =============================================================================
# .env.dev.local が存在する場合のみ実行
if [ -f ".env.dev.local" ]; then
  run_migration_prompt
  run_seed_prompt
fi

# =============================================================================
# 5. Vercel 環境変数設定（常に実行）
# =============================================================================
# DB URLがなくてもSupabase URL/Keyは設定する
if ! setup_vercel; then
  print_warning "Vercel環境変数設定に失敗しましたが、処理を続行します"
fi

# =============================================================================
# 6. Vercel設定用ファイルの確認
# =============================================================================
print_info "Vercel設定用ファイルを確認しています..."
print_info "  ※ 本番環境の POSTGRES_URL / DIRECT_URL は Vercel 環境変数で管理します"
print_info "  ※ ローカル開発はローカルDBを使用するため、.env.dev.local はVercel設定専用です"

echo ""

# .env.dev.local の確認
if [ -f ".env.dev.local" ]; then
  print_success ".env.dev.local: 存在します（Development/Preview環境用）"
else
  print_warning ".env.dev.local: ファイルが見つかりません"
  print_info "  以下の形式で作成してください:"
  echo "    POSTGRES_URL=\"postgresql://postgres.xxx:password@db.xxx.supabase.co:5432/postgres\""
  if [ -n "$DEV_PROJECT_REF" ]; then
    print_info "  取得先: https://supabase.com/dashboard/project/${DEV_PROJECT_REF}/settings/database"
    echo "    → Connection string > URI をコピー"
  fi
fi

echo ""

# =============================================================================
# 完了サマリー
# =============================================================================
echo ""
echo "========================================="
echo "   セットアップ完了"
echo "========================================="
echo ""

print_info "設定内容:"
echo "  【本番用プロジェクト】"
echo "  - Supabase Project: ${SUPABASE_PROJECT_NAME:-N/A}"
echo "  - Project Ref: ${PROJECT_REF:-N/A}"
echo "  - Region: ap-northeast-1 (Tokyo)"
echo "  - DB Password: ${DB_PASSWORD:-（既存プロジェクト）}"
if [ -n "$DEV_PROJECT_REF" ]; then
  echo ""
  echo "  【開発用プロジェクト】"
  echo "  - Supabase Project: dev-${PROJECT_NAME}"
  echo "  - Project Ref: ${DEV_PROJECT_REF}"
  echo "  - Region: ap-northeast-1 (Tokyo)"
  echo "  - DB Password: ${DEV_DB_PASSWORD:-（既存プロジェクト）}"
fi
echo "  - Vercel 環境変数: 設定済み"

echo ""
echo "  【Vercel設定用ファイル】"
echo "  ※ 本番環境のDB接続情報は Vercel 環境変数で管理（ローカルにファイルを置かない）"
echo "  ※ ローカル開発はローカルDBを使用"
if [ -f ".env.dev.local" ]; then
  echo "  - .env.dev.local: 存在（Development/Preview環境用）"
else
  echo "  - .env.dev.local: 未作成（要作成）"
fi

echo ""

# Vercel プロジェクト情報を取得
if [ -f ".vercel/project.json" ]; then
  # jqが利用可能な場合は使用
  if command -v jq >/dev/null 2>&1; then
    VERCEL_PROJECT_ID=$(jq -r '.projectId // empty' .vercel/project.json 2>/dev/null)
    VERCEL_ORG_ID=$(jq -r '.orgId // empty' .vercel/project.json 2>/dev/null)
    VERCEL_PROJECT_NAME=$(jq -r '.projectName // empty' .vercel/project.json 2>/dev/null)
  else
    VERCEL_PROJECT_ID=$(grep -o '"projectId"[[:space:]]*:[[:space:]]*"[^"]*"' .vercel/project.json 2>/dev/null | cut -d'"' -f4)
    VERCEL_ORG_ID=$(grep -o '"orgId"[[:space:]]*:[[:space:]]*"[^"]*"' .vercel/project.json 2>/dev/null | cut -d'"' -f4)
    VERCEL_PROJECT_NAME=$(grep -o '"projectName"[[:space:]]*:[[:space:]]*"[^"]*"' .vercel/project.json 2>/dev/null | cut -d'"' -f4)
  fi
  # プロジェクト名が取得できなかった場合はgitリポジトリ名をフォールバック
  if [ -z "$VERCEL_PROJECT_NAME" ]; then
    VERCEL_PROJECT_NAME=$(basename "$(git rev-parse --show-toplevel 2>/dev/null)" 2>/dev/null)
  fi
fi

# vercel env ls の出力からリンクされたプロジェクトのorg slugを取得
# 出力例: > Environment Variables found for org-slug/project-name [xxxms]
VERCEL_ENV_LS_OUTPUT=$(vercel env ls production 2>&1 | grep "Environment Variables found for" | head -1)
if [ -n "$VERCEL_ENV_LS_OUTPUT" ]; then
  # org-slug/project-name の形式から org-slug を抽出
  VERCEL_ORG_NAME=$(echo "$VERCEL_ENV_LS_OUTPUT" | sed 's/.*Environment Variables found for //' | sed 's/\[.*//' | cut -d'/' -f1 | tr -d ' ')
fi

# 取得できない場合は vercel project ls の出力からフォールバック
if [ -z "$VERCEL_ORG_NAME" ]; then
  VERCEL_ORG_NAME=$(vercel project ls 2>&1 | grep "Fetching projects in" | sed 's/.*Fetching projects in //' | tr -d '\n')
fi

# それでも取得できない場合は vercel team ls からフォールバック
if [ -z "$VERCEL_ORG_NAME" ]; then
  VERCEL_ORG_NAME=$(vercel team ls 2>&1 | grep -E "^[a-z0-9-]+" | head -1 | awk '{print $1}')
fi

# 自動設定済み項目を表示
print_info "自動設定済み:"
echo "  - Function リージョン: Tokyo (hnd1) ※ vercel.json で設定済み"
if [ "$SETUP_PRODUCTION_BRANCH" = "y" ] || [ "$SETUP_PRODUCTION_BRANCH" = "Y" ]; then
  if [ -n "$VERCEL_TOKEN" ]; then
    echo "  - Production Branch: release"
  fi
fi
if [ "$SETUP_PREVIEW_DOMAIN" = "y" ] || [ "$SETUP_PREVIEW_DOMAIN" = "Y" ]; then
  if [ -n "$VERCEL_TOKEN" ]; then
    echo "  - Preview Domain: dev-${PROJECT_NAME:-$DEFAULT_PROJECT_NAME}.if-tech-system.app → main ブランチ"
  fi
fi
echo ""

# 手動で必要な作業
print_info "手動で必要な作業:"
MANUAL_TASK_NUM=1

echo "  ${MANUAL_TASK_NUM}. Supabase Dashboard で認証設定"
echo "     - メールアドレス確認をオフにする（開発時推奨）"
echo "       Authentication → Providers → Email → 「Confirm email」をオフ"
echo "     - DATA APIを無効化する（開発時推奨）"
echo "       https://supabase.com/dashboard/project/${PROJECT_REF}/settings/api"
echo "     - 必要に応じて他の認証プロバイダーを設定"
if [ -n "$PROJECT_REF" ]; then
  echo "     https://supabase.com/dashboard/project/${PROJECT_REF}/auth/providers"
fi
MANUAL_TASK_NUM=$((MANUAL_TASK_NUM + 1))

echo "  ${MANUAL_TASK_NUM}. Vercel Dashboard で GitHub 連携を設定"
if [ -n "$VERCEL_PROJECT_NAME" ]; then
  echo "     https://vercel.com/${VERCEL_ORG_NAME}/${VERCEL_PROJECT_NAME}/settings/git"
else
  echo "     Project > Settings > Git"
fi
MANUAL_TASK_NUM=$((MANUAL_TASK_NUM + 1))

# Production Branch が未設定の場合のみ表示
if [ "$SETUP_PRODUCTION_BRANCH" != "y" ] && [ "$SETUP_PRODUCTION_BRANCH" != "Y" ] || [ -z "$VERCEL_TOKEN" ]; then
  echo "  ${MANUAL_TASK_NUM}. Vercel Dashboard でブランチ設定"
  echo "     - Production Branch: release"
  if [ -n "$VERCEL_PROJECT_NAME" ]; then
    echo "     https://vercel.com/${VERCEL_ORG_NAME}/${VERCEL_PROJECT_NAME}/settings/git"
  fi
  MANUAL_TASK_NUM=$((MANUAL_TASK_NUM + 1))
fi

# Preview Domain が未設定の場合のみ表示
if [ "$SETUP_PREVIEW_DOMAIN" != "y" ] && [ "$SETUP_PREVIEW_DOMAIN" != "Y" ] || [ -z "$VERCEL_TOKEN" ]; then
  echo "  ${MANUAL_TASK_NUM}. Vercel Dashboard で Preview ドメイン設定"
  echo "     - ドメイン: dev-${PROJECT_NAME:-$DEFAULT_PROJECT_NAME}.if-tech-system.app"
  echo "     - Git Branch: main"
  if [ -n "$VERCEL_PROJECT_NAME" ]; then
    echo "     https://vercel.com/${VERCEL_ORG_NAME}/${VERCEL_PROJECT_NAME}/settings/domains"
  fi
fi
echo ""

if [ -n "$DB_PASSWORD" ] || [ -n "$DEV_DB_PASSWORD" ]; then
  print_warning "重要: DBパスワードを安全な場所に保存してください"
  if [ -n "$DB_PASSWORD" ]; then
    echo "  本番用 DB Password: $DB_PASSWORD"
  fi
  if [ -n "$DEV_DB_PASSWORD" ]; then
    echo "  開発用 DB Password: $DEV_DB_PASSWORD"
  fi
  echo ""
fi

if [ -n "$DEV_ENCRYPTION_KEY" ] || [ -n "$PROD_ENCRYPTION_KEY" ]; then
  print_warning "重要: DB_ENCRYPTION_KEY を安全な場所に保存してください（失うと暗号化済みデータは復号不可）"
  if [ -n "$DEV_ENCRYPTION_KEY" ]; then
    echo "  dev  (preview/development): $DEV_ENCRYPTION_KEY"
  fi
  if [ -n "$PROD_ENCRYPTION_KEY" ]; then
    echo "  prod (production):          $PROD_ENCRYPTION_KEY"
  fi
  echo ""
fi

print_success "セットアップが完了しました！"

# =============================================================================
# コンソールURL表示
# =============================================================================
echo ""
print_info "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
print_info "コンソールURL"
print_info "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Supabase Console URLs
if [ -n "$PROJECT_REF" ]; then
  echo ""
  echo "  📦 Supabase (本番)"
  echo "  ├─ Dashboard:    https://supabase.com/dashboard/project/${PROJECT_REF}"
  echo "  ├─ API Settings: https://supabase.com/dashboard/project/${PROJECT_REF}/settings/api"
  echo "  ├─ Database:     https://supabase.com/dashboard/project/${PROJECT_REF}/settings/database"
  echo "  └─ Auth:         https://supabase.com/dashboard/project/${PROJECT_REF}/auth/users"
fi

if [ -n "$DEV_PROJECT_REF" ]; then
  echo ""
  echo "  📦 Supabase (開発)"
  echo "  ├─ Dashboard:    https://supabase.com/dashboard/project/${DEV_PROJECT_REF}"
  echo "  ├─ API Settings: https://supabase.com/dashboard/project/${DEV_PROJECT_REF}/settings/api"
  echo "  ├─ Database:     https://supabase.com/dashboard/project/${DEV_PROJECT_REF}/settings/database"
  echo "  └─ Auth:         https://supabase.com/dashboard/project/${DEV_PROJECT_REF}/auth/users"
fi

# Vercel Console URLs
if [ -n "$VERCEL_PROJECT_NAME" ]; then
  echo ""
  echo "  ▲ Vercel"
  echo "  ├─ Dashboard:    https://vercel.com/${VERCEL_ORG_NAME}/${VERCEL_PROJECT_NAME}"
  echo "  ├─ Deployments:  https://vercel.com/${VERCEL_ORG_NAME}/${VERCEL_PROJECT_NAME}/deployments"
  echo "  ├─ Settings:     https://vercel.com/${VERCEL_ORG_NAME}/${VERCEL_PROJECT_NAME}/settings"
  echo "  └─ Environment:  https://vercel.com/${VERCEL_ORG_NAME}/${VERCEL_PROJECT_NAME}/settings/environment-variables"
fi

echo ""
print_info "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# =============================================================================
# README.md にコンソールURL情報を書き出し
# =============================================================================
update_readme_console_urls "$PROJECT_REF" "$DEV_PROJECT_REF" "$VERCEL_ORG_NAME" "$VERCEL_PROJECT_NAME"

# =============================================================================
# Vercelデプロイ確認
# =============================================================================
deploy_to_vercel

echo ""
print_success "すべての処理が完了しました！ 🎉"
