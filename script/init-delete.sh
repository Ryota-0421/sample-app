#!/bin/bash

# プロジェクト初期化スクリプト（チェックボックスUI版）
# 不要な機能やディレクトリを選択的に削除し、プロジェクトを初期化する

set -e

# 色付き出力用の関数
print_info() {
  printf "\033[34m%s\033[0m\n" "$1"
}

print_success() {
  printf "\033[32m✓ %s\033[0m\n" "$1"
}

print_warning() {
  printf "\033[33m⚠ %s\033[0m\n" "$1"
}

print_error() {
  printf "\033[31m✗ %s\033[0m\n" "$1"
}

# カーソル制御
hide_cursor() {
  printf "\033[?25l"
}

show_cursor() {
  printf "\033[?25h"
}

move_cursor_up() {
  printf "\033[%sA" "$1"
}

move_cursor_down() {
  printf "\033[%sB" "$1"
}

clear_line() {
  printf "\r\033[K"
}

# トラップ設定（終了時にカーソルを表示）
trap 'show_cursor' EXIT INT TERM

# ヘッダー表示
clear
echo "========================================="
echo "   テンプレートプロジェクト初期化ツール"
echo "========================================="
echo ""

# =========================================
# 認証プロバイダー選択（ラジオボタン形式）
# =========================================
print_info "使用する認証プロバイダーを選択してください"
echo ""
echo "  [↑/↓] または [j/k] で移動、[Enter] で確定"
echo ""

# 認証プロバイダーリスト
declare -a AUTH_PROVIDERS=(
  "cognito:AWS Cognito"
  "supabase:Supabase Auth"
)

# 認証プロバイダー選択UI
AUTH_CURRENT=0
AUTH_TOTAL=${#AUTH_PROVIDERS[@]}

draw_auth_menu() {
  for i in "${!AUTH_PROVIDERS[@]}"; do
    local provider="${AUTH_PROVIDERS[$i]}"
    local desc="${provider#*:}"

    clear_line
    if [ $i -eq $AUTH_CURRENT ]; then
      printf "\033[7m  (●) %s\033[0m\n" "$desc"
    else
      printf "  ( ) %s\n" "$desc"
    fi
  done
}

hide_cursor
draw_auth_menu

while true; do
  IFS= read -r -s -n1 key

  if [[ $key == $'\e' ]]; then
    read -r -s -n2 key
    case $key in
      '[A'|'[D')
        if [ $AUTH_CURRENT -gt 0 ]; then
          ((AUTH_CURRENT--))
          move_cursor_up $AUTH_TOTAL
          draw_auth_menu
        fi
        ;;
      '[B'|'[C')
        if [ $AUTH_CURRENT -lt $((AUTH_TOTAL - 1)) ]; then
          ((AUTH_CURRENT++))
          move_cursor_up $AUTH_TOTAL
          draw_auth_menu
        fi
        ;;
    esac
  else
    case $key in
      'k'|'K')
        if [ $AUTH_CURRENT -gt 0 ]; then
          ((AUTH_CURRENT--))
          move_cursor_up $AUTH_TOTAL
          draw_auth_menu
        fi
        ;;
      'j'|'J')
        if [ $AUTH_CURRENT -lt $((AUTH_TOTAL - 1)) ]; then
          ((AUTH_CURRENT++))
          move_cursor_up $AUTH_TOTAL
          draw_auth_menu
        fi
        ;;
      '')
        break
        ;;
      'q'|'Q')
        show_cursor
        echo ""
        print_error "キャンセルされました"
        exit 1
        ;;
    esac
  fi
done

show_cursor

# 選択された認証プロバイダーを取得
SELECTED_AUTH_PROVIDER="${AUTH_PROVIDERS[$AUTH_CURRENT]%%:*}"
SELECTED_AUTH_DESC="${AUTH_PROVIDERS[$AUTH_CURRENT]#*:}"

echo ""
print_success "選択された認証プロバイダー: $SELECTED_AUTH_DESC"
echo ""

# =========================================
# 機能削除選択（チェックボックス形式）
# =========================================
print_info "削除する機能を選択してください"
echo ""
echo "  [Space] で選択/解除、[Enter] で確定"
echo "  [↑/↓] または [j/k] で移動"
echo ""

# 機能リスト
declare -a FEATURES=(
  "native:React Native (/nativeディレクトリ)"
  "auth:認証機能を完全削除（認可のみ残す場合は選択しない）"
  "admin:管理画面＆管理権限"
  "billing:課金機能 (Stripe/サブスクリプション)"
  "notification:通知機能"
  "scrape:スクレイピング機能 (/scrapeディレクトリ)"
  "artillery:負荷テスト (Artillery)"
  "aws:AWS インフラ (/awsディレクトリ)"
  "dev:開発環境ページ (/src/app/(dev))"
)

# 選択状態を管理する配列
declare -a SELECTED
for i in "${!FEATURES[@]}"; do
  SELECTED[$i]=0
done

# 現在の位置
CURRENT=0
TOTAL=${#FEATURES[@]}

# UI描画関数
draw_menu() {
  for i in "${!FEATURES[@]}"; do
    local feature="${FEATURES[$i]}"
    local key="${feature%%:*}"
    local desc="${feature#*:}"
    
    clear_line
    if [ $i -eq $CURRENT ]; then
      # 現在の位置はハイライト
      if [ ${SELECTED[$i]} -eq 1 ]; then
        printf "\033[7m  [✓] %s\033[0m\n" "$desc"
      else
        printf "\033[7m  [ ] %s\033[0m\n" "$desc"
      fi
    else
      # その他の項目
      if [ ${SELECTED[$i]} -eq 1 ]; then
        printf "  [✓] %s\n" "$desc"
      else
        printf "  [ ] %s\n" "$desc"
      fi
    fi
  done
}

# チェックボックスUI
hide_cursor
draw_menu

while true; do
  # キー入力を読む
  IFS= read -r -s -n1 key
  
  # 矢印キーの処理
  if [[ $key == $'\e' ]]; then
    read -r -s -n2 key
    case $key in
      '[A'|'[D') # 上矢印
        if [ $CURRENT -gt 0 ]; then
          ((CURRENT--))
          move_cursor_up $TOTAL
          draw_menu
        fi
        ;;
      '[B'|'[C') # 下矢印
        if [ $CURRENT -lt $((TOTAL - 1)) ]; then
          ((CURRENT++))
          move_cursor_up $TOTAL
          draw_menu
        fi
        ;;
    esac
  else
    case $key in
      'k'|'K') # k（上移動）
        if [ $CURRENT -gt 0 ]; then
          ((CURRENT--))
          move_cursor_up $TOTAL
          draw_menu
        fi
        ;;
      'j'|'J') # j（下移動）
        if [ $CURRENT -lt $((TOTAL - 1)) ]; then
          ((CURRENT++))
          move_cursor_up $TOTAL
          draw_menu
        fi
        ;;
      ' ') # スペース（選択/解除）
        if [ ${SELECTED[$CURRENT]} -eq 0 ]; then
          SELECTED[$CURRENT]=1
        else
          SELECTED[$CURRENT]=0
        fi
        move_cursor_up $TOTAL
        draw_menu
        ;;
      '') # Enter（確定）
        break
        ;;
      'q'|'Q') # q（キャンセル）
        show_cursor
        echo ""
        print_error "キャンセルされました"
        exit 1
        ;;
    esac
  fi
done

show_cursor
echo ""
echo ""

# 選択された機能を収集
REMOVE_FEATURES=""
for i in "${!FEATURES[@]}"; do
  if [ ${SELECTED[$i]} -eq 1 ]; then
    feature="${FEATURES[$i]}"
    key="${feature%%:*}"
    REMOVE_FEATURES="$REMOVE_FEATURES $key"
  fi
done

if [ -z "$REMOVE_FEATURES" ]; then
  print_info "削除する機能が選択されていません"
else
  print_info "選択された削除対象:"
  for feature in $REMOVE_FEATURES; do
    for item in "${FEATURES[@]}"; do
      key="${item%%:*}"
      desc="${item#*:}"
      if [ "$key" = "$feature" ]; then
        echo "  - $desc"
      fi
    done
  done
fi

echo ""
print_info "クリーンアップオプション"
echo ""

# クリーンアップオプション（Y/Nデフォルト付き）
printf "  サンプルデータ・シードデータを削除しますか？ (y/N): "
read REMOVE_SEED
REMOVE_SEED=${REMOVE_SEED:-n}

printf "  マイグレーションファイルを削除しますか？ (y/N): "
read REMOVE_MIGRATIONS
REMOVE_MIGRATIONS=${REMOVE_MIGRATIONS:-n}

printf "  スクリーンショットを削除しますか？ (y/N): "
read REMOVE_SCREENSHOTS
REMOVE_SCREENSHOTS=${REMOVE_SCREENSHOTS:-n}

echo ""
print_info "処理を開始します..."
echo ""

# Claude用の指示書ファイル
CLAUDE_INSTRUCTIONS_FILE="./claude_removal_instructions.md"

# Claude Code用の指示書を初期化
cat > "$CLAUDE_INSTRUCTIONS_FILE" << 'EOF'
# プロジェクト初期化 - 削除指示書

以下のファイルを削除または修正してください。

## 削除対象ファイル・修正項目

EOF

# 削除されたディレクトリを記録
DELETED_DIRS=""

# 機能ごとの処理
for feature in $REMOVE_FEATURES; do
  case $feature in
    "native")
      # ディレクトリを直接削除
      if [ -d "native/" ]; then
        rm -rf "native/"
        print_success "削除: native/"
        DELETED_DIRS="$DELETED_DIRS native"
      fi

      # Location関連のWeb側ファイルを削除
      if [ -d "src/app/(user)/location/" ]; then
        rm -rf "src/app/(user)/location/"
        print_success "削除: src/app/(user)/location/"
      fi
      if [ -f "schema/location.ts" ]; then
        rm -f "schema/location.ts"
        print_success "削除: schema/location.ts"
      fi
      if [ -f "server/repository/location.ts" ]; then
        rm -f "server/repository/location.ts"
        print_success "削除: server/repository/location.ts"
      fi
      if [ -f "server/router/location.ts" ]; then
        rm -f "server/router/location.ts"
        print_success "削除: server/router/location.ts"
      fi

      # プッシュ通知関連のWeb側ファイルを削除
      if [ -f "src/util/notification.ts" ]; then
        rm -f "src/util/notification.ts"
        print_success "削除: src/util/notification.ts"
      fi

      # Claude用の指示書に追記
      cat >> "$CLAUDE_INSTRUCTIONS_FILE" << 'EOF'
### React Native関連

- package.json から以下を削除:
  - `native` 関連のスクリプト (setup:native, ios, android など)
  - React Native関連の依存関係
- lib/trpc から nativeApi 関連のコードを削除

### プッシュ通知機能の削除

- server/router/index.ts から notification 関連の import と router を削除
- prisma/schema.prisma から Notification モデルを削除（存在する場合）

### Location機能の削除

- server/router/index.ts から location 関連の import と router を削除
- prisma/schema.prisma から Location モデルを削除
- 上記削除後、マイグレーションを実行: `bunx prisma migrate dev --name remove_native_features`

EOF
      ;;
      
    "auth")
      # ディレクトリを直接削除
      for dir in "src/app/(auth)/" "src/app/api/auth/" "lib/supabase/"; do
        if [ -d "$dir" ]; then
          rm -rf "$dir"
          print_success "削除: $dir"
        fi
      done
      
      # ファイルを直接削除
      if [ -f "server/middleware/auth.ts" ]; then
        rm -f "server/middleware/auth.ts"
        print_success "削除: server/middleware/auth.ts"
      fi
      
      # Claude用の指示書に追記
      cat >> "$CLAUDE_INSTRUCTIONS_FILE" << 'EOF'
### 認証・認可機能関連

- src/hooks/useAuth.ts を確認して削除
- server/router/index.ts から auth 関連の import と router を削除
- server/middleware/ から認可関連のミドルウェアを削除
- prisma/schema.prisma から Role enum と User.role フィールドを削除
- .env と .env.example から Supabase 関連の環境変数を削除

EOF
      ;;
      
    "admin")
      # ディレクトリを直接削除
      if [ -d "src/app/admin/" ]; then
        rm -rf "src/app/admin/"
        print_success "削除: src/app/admin/"
      fi
      
      # ファイルを直接削除
      for file in "server/router/admin.ts" "server/middleware/admin.ts"; do
        if [ -f "$file" ]; then
          rm -f "$file"
          print_success "削除: $file"
        fi
      done
      
      # Claude用の指示書に追記
      cat >> "$CLAUDE_INSTRUCTIONS_FILE" << 'EOF'
### 管理画面＆管理権限関連

- server/router/index.ts から admin 関連の import と router を削除
- prisma/schema.prisma から Role enum を削除または ADMIN ロールを削除
- server/middleware/ から adminProcedure などの管理者権限チェックを削除
- ユーザー管理機能に関連するコードを削除

EOF
      ;;
      
    "billing")
      # ディレクトリを直接削除
      for dir in "src/app/(auth)/billing/" "src/app/(auth)/subscription/" "src/app/api/webhooks/stripe/" "lib/stripe/"; do
        if [ -d "$dir" ]; then
          rm -rf "$dir"
          print_success "削除: $dir"
        fi
      done
      
      # ファイルを直接削除
      for file in "server/router/billing.ts" "server/router/subscription.ts" "server/service/stripe.ts" "schema/subscription.ts"; do
        if [ -f "$file" ]; then
          rm -f "$file"
          print_success "削除: $file"
        fi
      done
      
      # Claude用の指示書に追記
      cat >> "$CLAUDE_INSTRUCTIONS_FILE" << 'EOF'
### 課金機能関連

- prisma/schema.prisma から以下のモデルを削除:
  - Subscription
  - Payment
  - 関連するリレーション
- server/router/index.ts から billing, subscription 関連の import と router を削除
- package.json から stripe 関連の依存関係を削除
- .env と .env.example から STRIPE 関連の環境変数を削除

EOF
      ;;
      
    "notification")
      # ディレクトリを直接削除
      for dir in "src/app/(auth)/notifications/" "native/app/(auth)/notifications/"; do
        if [ -d "$dir" ]; then
          rm -rf "$dir"
          print_success "削除: $dir"
        fi
      done

      # ファイルを直接削除
      for file in "server/router/notification.ts" "server/service/notification.ts" "native/hooks/useNotifications.ts"; do
        if [ -f "$file" ]; then
          rm -f "$file"
          print_success "削除: $file"
        fi
      done

      # Claude用の指示書に追記
      cat >> "$CLAUDE_INSTRUCTIONS_FILE" << 'EOF'
### 通知機能関連

- prisma/schema.prisma から Notification モデルを削除
- server/router/index.ts から notification 関連の import と router を削除
- src/util/notification.ts を確認して必要に応じて削除または修正

EOF
      ;;

    "scrape")
      # ディレクトリを直接削除
      if [ -d "scrape/" ]; then
        rm -rf "scrape/"
        print_success "削除: scrape/"
        DELETED_DIRS="$DELETED_DIRS scrape"
      fi
      ;;

    "artillery")
      # ディレクトリを直接削除
      if [ -d "lib/artillery/" ]; then
        rm -rf "lib/artillery/"
        print_success "削除: lib/artillery/"
      fi
      
      # Claude用の指示書に追記
      cat >> "$CLAUDE_INSTRUCTIONS_FILE" << 'EOF'
### 負荷テスト関連

- package.json から artillery 関連のスクリプトと依存関係を削除

EOF
      ;;
      
    "aws")
      # ディレクトリを直接削除
      if [ -d "aws/" ]; then
        rm -rf "aws/"
        print_success "削除: aws/"
        DELETED_DIRS="$DELETED_DIRS aws"
      fi

      # Claude用の指示書に追記
      cat >> "$CLAUDE_INSTRUCTIONS_FILE" << 'EOF'
### AWS インフラ関連

- package.json から AWS インフラ関連のスクリプトと依存関係を削除
- .github/workflows/ から AWS デプロイ関連のワークフローを削除
- AWS 関連の環境変数を .env と .env.example から削除

EOF
      ;;
      
    "dev")
      # ディレクトリを直接削除
      if [ -d "src/app/(dev)/" ]; then
        rm -rf "src/app/(dev)/"
        print_success "削除: src/app/(dev)/"
      fi
      
      # Claude用の指示書に追記
      cat >> "$CLAUDE_INSTRUCTIONS_FILE" << 'EOF'
### 開発環境ページ関連

- src/app/(dev)/ ディレクトリとその中の全ファイルを削除済み
- 開発用のtRPCパネル (/api/trpc/panel) へのリンクなどがある場合は削除

EOF
      ;;
  esac
done

# シードデータの削除
if [ "$REMOVE_SEED" = "y" ] || [ "$REMOVE_SEED" = "Y" ]; then
  if [ -f "prisma/seed.ts" ]; then
    rm -f "prisma/seed.ts"
    print_success "削除: prisma/seed.ts"
  fi
  if [ -d "prisma/seeds/" ]; then
    rm -rf "prisma/seeds/"
    print_success "削除: prisma/seeds/"
  fi
  
  cat >> "$CLAUDE_INSTRUCTIONS_FILE" << 'EOF'
### シードデータ

- package.json の prisma.seed 設定を削除

EOF
fi

# マイグレーションファイルの削除（ディレクトリは残す）
if [ "$REMOVE_MIGRATIONS" = "y" ] || [ "$REMOVE_MIGRATIONS" = "Y" ]; then
  if [ -d "prisma/migrations/" ]; then
    rm -rf prisma/migrations/*
    print_success "削除: prisma/migrations/ の中身"
  fi

  cat >> "$CLAUDE_INSTRUCTIONS_FILE" << 'EOF'
### マイグレーションファイル

- prisma/migrations/ ディレクトリを削除済み
- 新規プロジェクトとして `bunx prisma migrate dev --name init` でマイグレーションを再作成してください

EOF
fi

# スクリーンショットの削除
if [ "$REMOVE_SCREENSHOTS" = "y" ] || [ "$REMOVE_SCREENSHOTS" = "Y" ]; then
  if [ -d "screenshot/" ]; then
    rm -rf screenshot/*
    print_success "削除: screenshot/ の中身"
  fi
fi

# 最終指示を追加
cat >> "$CLAUDE_INSTRUCTIONS_FILE" << 'EOF'

## 最終確認

1. 削除後にビルドエラーがないか確認してください
2. TypeScriptの型エラーがないか確認してください
3. 必要に応じてimport文を修正してください
4. tRPCルーターから削除した機能のimportとエクスポートを削除してください

## 実行コマンド

修正後、以下のコマンドで環境を再構築してください:

```bash
# 依存関係の再インストール
bun install

# 型チェック
bun run typecheck

# ビルドテスト
bun run build
```
EOF

# =========================================
# 認証プロバイダーの設定と不要ファイルの削除
# =========================================
echo ""
print_info "認証プロバイダーを設定しています..."

# lib/auth/config.ts の AUTH_PROVIDER を更新
AUTH_CONFIG_FILE="lib/auth/config.ts"
if [ -f "$AUTH_CONFIG_FILE" ]; then
  if [ "$SELECTED_AUTH_PROVIDER" = "cognito" ]; then
    sed -i '' "s/AUTH_PROVIDER: AuthProviderType = 'supabase'/AUTH_PROVIDER: AuthProviderType = 'cognito'/g" "$AUTH_CONFIG_FILE"
    print_success "設定: AUTH_PROVIDER = 'cognito'"

    # Supabase関連ディレクトリを削除
    if [ -d "lib/supabase/" ]; then
      rm -rf "lib/supabase/"
      print_success "削除: lib/supabase/"
    fi

    # Claude用の指示書に追記
    cat >> "$CLAUDE_INSTRUCTIONS_FILE" << 'EOF'
### 認証プロバイダー設定 (Cognito選択)

- lib/auth/config.ts で AUTH_PROVIDER = 'cognito' に設定済み
- lib/supabase/ ディレクトリを削除済み
- .env と .env.example から SUPABASE_* 関連の環境変数を削除

EOF
  else
    sed -i '' "s/AUTH_PROVIDER: AuthProviderType = 'cognito'/AUTH_PROVIDER: AuthProviderType = 'supabase'/g" "$AUTH_CONFIG_FILE"
    print_success "設定: AUTH_PROVIDER = 'supabase'"

    # Cognito関連ディレクトリを削除
    if [ -d "lib/cognito/" ]; then
      rm -rf "lib/cognito/"
      print_success "削除: lib/cognito/"
    fi

    # Claude用の指示書に追記
    cat >> "$CLAUDE_INSTRUCTIONS_FILE" << 'EOF'
### 認証プロバイダー設定 (Supabase選択)

- lib/auth/config.ts で AUTH_PROVIDER = 'supabase' に設定済み
- lib/cognito/ ディレクトリを削除済み
- .env と .env.example から AWS_COGNITO_* 関連の環境変数を削除
- cdk/ を使用する場合、Cognito User Pool の作成を除外

EOF
  fi
else
  print_warning "スキップ: $AUTH_CONFIG_FILE が見つかりません"
fi

echo ""
print_success "ディレクトリとファイルの削除が完了しました"
print_success "Claude Code用の削除指示書を生成しました: $CLAUDE_INSTRUCTIONS_FILE"

# =========================================
# 環境変数ファイルの作成
# =========================================
echo ""
print_info "環境変数ファイルを作成しています..."

# .env.dev.local の作成
if [ ! -f ".env.dev.local" ]; then
  cat > ".env.dev.local" << 'EOF'
# 開発環境用 Supabase DB接続
# setup-cloud.sh で設定した dev-{project} の値を使用

POSTGRES_URL=
DIRECT_URL=
EOF
  print_success "作成: .env.dev.local"
else
  print_info "スキップ: .env.dev.local (既に存在)"
fi

# .env.prod.local は作成しない（本番DB接続情報はVercel環境変数で管理）

echo ""
print_info "次のステップ:"
echo "  1. 生成された指示書 (claude_removal_instructions.md) の内容をClaude Codeで実行"
echo "  2. bun install で依存関係を再インストール"
echo "  3. bun run typecheck で型エラーを確認"
echo "  4. bun run setup:cloud で Supabase/Vercel を設定"
echo "  5. .env.dev.local に POSTGRES_URL を設定（本番はVercel環境変数で管理）"