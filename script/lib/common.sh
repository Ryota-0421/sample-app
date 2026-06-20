#!/bin/bash

# =============================================================================
# 共通ユーティリティ関数
# =============================================================================
#
# このファイルは setup-cloud.sh から source されます
# 単独では実行しないでください
#
# =============================================================================

# # 仕様
# ## DBのURLの形式
# - トランザクションプーラー: postgresql://postgres.xxx:password@aws-X-ap-northeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=5
# - セッションプーラー: postgresql://postgres.xxx:password@aws-X-ap-northeast-1.pooler.supabase.com:5432/postgres
# - ※ aws-X は aws-0 または aws-1 など。既存.envから自動検出、または SUPABASE_POOLER_PREFIX 環境変数で指定可能
#
# 1. localの.env.dev.local を自動生成する（.env.prod.local は使用しない）
#   - セッションプーラーURLをローカルファイルに設定する
# 2. POSTGRES_URL と DIRECT_URL は両方ともトランザクションプーラーに変換してVercelに設定する

# =============================================================================
# 色付き出力関数
# =============================================================================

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
# ユーティリティ関数
# =============================================================================

# ランダムパスワード生成（32文字）
generate_password() {
  LC_ALL=C tr -dc 'A-Za-z0-9' </dev/urandom | head -c 64
}

# =============================================================================
# Supabase Pooler ホスト検出
# =============================================================================

# Supabase CLIのアクセストークンを取得
get_supabase_access_token() {
  local config_file="$HOME/.config/supabase/access-token"
  if [ -f "$config_file" ]; then
    cat "$config_file"
  else
    echo ""
  fi
}

# Supabase APIからPoolerホストを取得
# 引数: project_ref
fetch_pooler_host_from_api() {
  local project_ref=$1
  local access_token=$(get_supabase_access_token)

  if [ -z "$access_token" ] || [ -z "$project_ref" ]; then
    echo ""
    return
  fi

  # Supabase Management APIからプロジェクト情報を取得
  local api_response=$(curl -s -H "Authorization: Bearer ${access_token}" \
    "https://api.supabase.com/v1/projects/${project_ref}/database/connection-string?mode=pool" 2>/dev/null)

  # レスポンスからpoolerホストを抽出（セッションモードのURL）
  if [ -n "$api_response" ]; then
    # pooler.supabase.com の前のプレフィックスを抽出
    local pooler_host=$(echo "$api_response" | grep -oE "aws-[0-9]+-[a-z0-9-]+\.pooler\.supabase\.com" | head -1)
    if [ -n "$pooler_host" ]; then
      echo "$pooler_host"
      return
    fi
  fi

  echo ""
}

# Poolerホストのプレフィックスを検出（aws-0-ap-northeast-1, aws-1-ap-northeast-1など）
# 優先順位: 1. 環境変数 2. 既存の.envファイルから検出 3. APIから取得 4. デフォルト値
# 引数: project_ref (オプション、APIから取得する場合に使用)
detect_pooler_prefix() {
  local project_ref=${1:-}

  # 1. 環境変数で指定されている場合はそれを使用
  if [ -n "$SUPABASE_POOLER_PREFIX" ]; then
    echo "$SUPABASE_POOLER_PREFIX"
    return
  fi

  # 2. 既存の.envファイルからpooler URLを検出
  local pooler_url=""
  for env_file in ".env.dev.local" ".env"; do
    if [ -f "$env_file" ]; then
      pooler_url=$(grep -E "pooler\.supabase\.com" "$env_file" 2>/dev/null | head -1)
      if [ -n "$pooler_url" ]; then
        # aws-X-ap-northeast-1 のパターンを抽出
        local prefix=$(echo "$pooler_url" | grep -oE "aws-[0-9]+-[a-z0-9-]+" | head -1)
        if [ -n "$prefix" ]; then
          echo "$prefix"
          return
        fi
      fi
    fi
  done

  # 3. APIからPoolerホストを取得（project_refが指定されている場合）
  if [ -n "$project_ref" ]; then
    local api_host=$(fetch_pooler_host_from_api "$project_ref")
    if [ -n "$api_host" ]; then
      # aws-X-region.pooler.supabase.com から aws-X-region を抽出
      local prefix=$(echo "$api_host" | sed 's|\.pooler\.supabase\.com||')
      if [ -n "$prefix" ]; then
        echo "$prefix"
        return
      fi
    fi
  fi

  # 4. デフォルト値（ap-northeast-1リージョン用）
  echo "aws-0-ap-northeast-1"
}

# Poolerホストを取得
# 引数: project_ref (オプション)
get_pooler_host() {
  local project_ref=${1:-}
  local prefix=$(detect_pooler_prefix "$project_ref")
  echo "${prefix}.pooler.supabase.com"
}

# ダイレクトURLからトランザクションURLを生成
# 引数: direct_url, project_ref (オプション)
# 入力例: postgresql://postgres.xxx:password@db.xxx.supabase.co:5432/postgres
# 出力例: postgresql://postgres.xxx:password@aws-X-ap-northeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=5
convert_to_transaction_url() {
  local direct_url=$1
  local project_ref=${2:-}

  # 値がない場合は空を返す
  if [ -z "$direct_url" ]; then
    echo ""
    return
  fi

  local pooler_host=$(get_pooler_host "$project_ref")

  # db.xxx.supabase.co:5432 → {pooler_host}:6543
  # パラメータ追加: ?pgbouncer=true&connection_limit=5
  echo "$direct_url" | \
    sed "s|db\.[^:]*\.supabase\.co:5432|${pooler_host}:6543|" | \
    sed 's|/postgres$|/postgres?pgbouncer=true\&connection_limit=5|'
}

# ダイレクトURLからセッションプーラーURLを生成
# 引数: direct_url, project_ref (オプション)
# 入力例: postgresql://postgres.xxx:password@db.xxx.supabase.co:5432/postgres
# 出力例: postgresql://postgres.xxx:password@aws-X-ap-northeast-1.pooler.supabase.com:5432/postgres
convert_to_session_url() {
  local direct_url=$1
  local project_ref=${2:-}

  # 値がない場合は空を返す
  if [ -z "$direct_url" ]; then
    echo ""
    return
  fi

  local pooler_host=$(get_pooler_host "$project_ref")

  # db.xxx.supabase.co:5432 → {pooler_host}:5432
  # パラメータなし（セッションプーラー）
  echo "$direct_url" | \
    sed "s|db\.[^:]*\.supabase\.co:5432|${pooler_host}:5432|"
}

# API Key 取得関数（リトライ付き）
get_api_keys_with_retry() {
  local project_ref=$1
  local max_retries=5
  local retry_count=0
  local wait_time=3
  local api_keys=""

  # デバッグ: 取得対象のプロジェクト参照IDを表示
  if [ "$DEBUG" = "true" ]; then
    print_info "[DEBUG] get_api_keys_with_retry: project_ref=$project_ref"
  fi

  while [ $retry_count -lt $max_retries ]; do
    api_keys=$(supabase projects api-keys --project-ref "$project_ref" 2>&1)
    local exit_code=$?

    # デバッグ: コマンドの終了コードと出力を表示
    if [ "$DEBUG" = "true" ]; then
      print_info "[DEBUG] supabase projects api-keys exit_code=$exit_code"
      print_info "[DEBUG] api_keys output:"
      echo "$api_keys" | head -10
    fi

    if [ $exit_code -eq 0 ] && [ -n "$api_keys" ]; then
      # 実際にキーが含まれているか確認
      if echo "$api_keys" | grep -q "anon"; then
        echo "$api_keys"
        return 0
      else
        if [ "$DEBUG" = "true" ]; then
          print_warning "[DEBUG] 'anon' key not found in output"
        fi
      fi
    fi

    retry_count=$((retry_count + 1))
    if [ $retry_count -lt $max_retries ]; then
      print_info "  API Key 取得を待機中... ($retry_count/$max_retries)"
      sleep $wait_time
      wait_time=$((wait_time + 2))
    fi
  done

  return 1
}

# .env.exampleから値を読み込む関数（改行と"を除去）
get_env_value() {
  local key=$1
  local file=${2:-.env.example}
  grep "^${key}=" "$file" 2>/dev/null | cut -d'=' -f2- | tr -d '"' | tr -d '\n'
}

# =============================================================================
# README.md 更新関数
# =============================================================================

# README.mdにコンソールURL情報を書き出す
update_readme_console_urls() {
  local readme_file="README.md"
  local project_ref=$1
  local dev_project_ref=$2
  local vercel_org_name=$3
  local vercel_project_name=$4

  if [ ! -f "$readme_file" ]; then
    print_warning "README.md が見つかりません"
    return 1
  fi

  echo ""
  printf "README.md にコンソールURL情報を書き出しますか？ (Y/n): "
  read UPDATE_README
  UPDATE_README=${UPDATE_README:-y}

  if [ "$UPDATE_README" != "y" ] && [ "$UPDATE_README" != "Y" ]; then
    print_info "README.md の更新をスキップしました"
    return 0
  fi

  # コンソールURLセクションを生成
  local console_section=""
  console_section+="## コンソールURL\n\n"

  if [ -n "$project_ref" ]; then
    console_section+="### Supabase (本番)\n"
    console_section+="- Dashboard: https://supabase.com/dashboard/project/${project_ref}\n"
    console_section+="- API Settings: https://supabase.com/dashboard/project/${project_ref}/settings/api\n"
    console_section+="- Database: https://supabase.com/dashboard/project/${project_ref}/settings/database\n"
    console_section+="- Auth: https://supabase.com/dashboard/project/${project_ref}/auth/users\n\n"
  fi

  if [ -n "$dev_project_ref" ]; then
    console_section+="### Supabase (開発)\n"
    console_section+="- Dashboard: https://supabase.com/dashboard/project/${dev_project_ref}\n"
    console_section+="- API Settings: https://supabase.com/dashboard/project/${dev_project_ref}/settings/api\n"
    console_section+="- Database: https://supabase.com/dashboard/project/${dev_project_ref}/settings/database\n"
    console_section+="- Auth: https://supabase.com/dashboard/project/${dev_project_ref}/auth/users\n\n"
  fi

  if [ -n "$vercel_project_name" ]; then
    console_section+="### Vercel\n"
    console_section+="- Dashboard: https://vercel.com/${vercel_org_name}/${vercel_project_name}\n"
    console_section+="- Deployments: https://vercel.com/${vercel_org_name}/${vercel_project_name}/deployments\n"
    console_section+="- Settings: https://vercel.com/${vercel_org_name}/${vercel_project_name}/settings\n"
    console_section+="- Environment: https://vercel.com/${vercel_org_name}/${vercel_project_name}/settings/environment-variables\n"
  fi

  # 既存のコンソールURLセクションを削除（あれば）
  if grep -q "^## コンソールURL" "$readme_file"; then
    # セクションの開始から次のセクション（## で始まる行）または EOF まで削除
    # macOS と Linux 両対応のため、一時ファイルを使用
    local temp_file=$(mktemp)
    awk '
      /^## コンソールURL/ { skip=1; next }
      /^## / && skip { skip=0 }
      !skip { print }
    ' "$readme_file" > "$temp_file"
    mv "$temp_file" "$readme_file"
  fi

  # README.md の最後にコンソールURLセクションを追加
  echo "" >> "$readme_file"
  printf "$console_section" >> "$readme_file"

  print_success "README.md にコンソールURL情報を書き出しました"
}
