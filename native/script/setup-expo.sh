#!/bin/bash

# =============================================================================
# Expo/EAS プロジェクトセットアップスクリプト
# =============================================================================
#
# 機能:
#   - EAS プロジェクト作成
#   - app.config.js の更新（name, slug, bundleIdentifier, package）
#   - eas.json の環境変数更新
#   - プッシュ通知設定（iOS APNs / Android FCM）
#
# 使い方:
#   bun run setup:expo
#
# =============================================================================

set -e

# 色付き出力用の関数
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

# ヘッダー表示
clear
echo "========================================="
echo "   Expo/EAS プロジェクトセットアップ"
echo "========================================="
echo ""

# =========================================
# 1. 前提条件チェック
# =========================================
print_info "[1/5] 前提条件の確認"

# EAS CLI チェック
if ! command -v eas >/dev/null 2>&1; then
  print_error "EAS CLI がインストールされていません"
  echo "  インストール: bun add -g eas-cli"
  exit 1
fi
EAS_VERSION=$(eas --version 2>/dev/null | head -1)
print_success "EAS CLI ($EAS_VERSION)"

# jq チェック
if ! command -v jq >/dev/null 2>&1; then
  print_error "jq がインストールされていません"
  echo "  インストール: brew install jq"
  exit 1
fi
JQ_VERSION=$(jq --version 2>/dev/null)
print_success "jq ($JQ_VERSION)"

echo ""

# =========================================
# 2. EAS ログイン
# =========================================
print_info "[2/5] EAS ログイン確認"

if ! eas whoami >/dev/null 2>&1; then
  print_warning "EAS にログインしていません"
  echo "ログインを実行します..."
  eas login
fi
EAS_USER=$(eas whoami 2>/dev/null)
print_success "EAS ログイン済み: $EAS_USER"

echo ""

# =========================================
# 3. プロジェクト情報の入力
# =========================================
print_info "[3/5] プロジェクト情報の入力"

# gitリポジトリ名をデフォルトのプロジェクト名として取得
DEFAULT_PROJECT_NAME=$(basename "$(git rev-parse --show-toplevel 2>/dev/null)" 2>/dev/null || echo "my-expo-app")

printf "プロジェクト名を入力してください (デフォルト: $DEFAULT_PROJECT_NAME): "
read PROJECT_NAME
PROJECT_NAME=${PROJECT_NAME:-$DEFAULT_PROJECT_NAME}

# slugは小文字・ハイフンのみ
SLUG=$(echo "$PROJECT_NAME" | tr '[:upper:]' '[:lower:]' | sed 's/[^a-z0-9-]/-/g')
printf "Expo slug を入力してください (デフォルト: $SLUG): "
read INPUT_SLUG
SLUG=${INPUT_SLUG:-$SLUG}

# bundle identifier
DEFAULT_BUNDLE_ID="com.iftech.$(echo "$SLUG" | sed 's/-//g')"
printf "iOS Bundle Identifier を入力してください (デフォルト: $DEFAULT_BUNDLE_ID): "
read BUNDLE_ID
BUNDLE_ID=${BUNDLE_ID:-$DEFAULT_BUNDLE_ID}

# Android package（通常はbundle idと同じ）
printf "Android Package を入力してください (デフォルト: $BUNDLE_ID): "
read ANDROID_PACKAGE
ANDROID_PACKAGE=${ANDROID_PACKAGE:-$BUNDLE_ID}

echo ""

# =========================================
# 4. EAS プロジェクト設定
# =========================================
print_info "[4/5] EAS プロジェクト設定"

# まず app.config.js を更新（slug等を先に設定してからEASにリンク）
print_info "app.config.js を更新しています..."

if [ -f "app.config.js" ]; then
  # name の更新
  sed -i.bak "s/name: '[^']*'/name: '$PROJECT_NAME'/" app.config.js

  # slug の更新
  sed -i.bak "s/slug: '[^']*'/slug: '$SLUG'/" app.config.js

  # iOS bundleIdentifier の更新
  sed -i.bak "s/bundleIdentifier: '[^']*'/bundleIdentifier: '$BUNDLE_ID'/" app.config.js

  # Android package の更新
  sed -i.bak "s/package: '[^']*'/package: '$ANDROID_PACKAGE'/" app.config.js

  rm -f app.config.js.bak
  print_success "app.config.js を更新しました"
else
  print_error "app.config.js が見つかりません"
  exit 1
fi

# 既存のプロジェクトIDを確認
EXISTING_PROJECT_ID=""
TEMPLATE_PROJECT_ID="769e6dd3-ed97-477f-b984-52ff433e8a1a"
if [ -f "app.config.js" ]; then
  EXISTING_PROJECT_ID=$(grep -oE "projectId: '[a-f0-9-]+'" app.config.js 2>/dev/null | grep -oE "[a-f0-9-]+" || echo "")
fi

# テンプレートのprojectIDの場合は新規作成が必要
NEED_NEW_PROJECT=false
if [ "$EXISTING_PROJECT_ID" = "$TEMPLATE_PROJECT_ID" ]; then
  print_warning "テンプレートのプロジェクトIDが検出されました"
  print_info "新しい slug '$SLUG' に対応する EAS プロジェクトを作成します..."
  NEED_NEW_PROJECT=true
elif [ -z "$EXISTING_PROJECT_ID" ]; then
  NEED_NEW_PROJECT=true
elif [ -n "$EXISTING_PROJECT_ID" ]; then
  print_success "既存の EAS プロジェクトID: $EXISTING_PROJECT_ID"
  printf "このプロジェクトIDを使用しますか？ (Y/n): "
  read USE_EXISTING
  USE_EXISTING=${USE_EXISTING:-y}

  if [ "$USE_EXISTING" = "n" ] || [ "$USE_EXISTING" = "N" ]; then
    NEED_NEW_PROJECT=true
  fi
fi

# EASプロジェクトの作成/リンク
if [ "$NEED_NEW_PROJECT" = true ]; then
  print_info "EAS プロジェクトを作成/リンクしています..."
  echo ""
  echo "※ 対話的なプロンプトが表示されます。"
  echo "  新規プロジェクトの場合は 'Create a new EAS project' を選択してください。"
  echo ""

  # テンプレートのprojectIdを削除（eas initが新規作成できるように）
  if [ "$EXISTING_PROJECT_ID" = "$TEMPLATE_PROJECT_ID" ]; then
    sed -i.bak "s/projectId: '$TEMPLATE_PROJECT_ID'/projectId: ''/" app.config.js
    rm -f app.config.js.bak
  fi

  # eas init を対話的に実行
  eas init || {
    print_warning "eas init が完了しませんでした。後で 'eas init' を実行してください。"
  }

  # プロジェクトIDを再取得
  sleep 1
  if [ -f "app.config.js" ]; then
    NEW_PROJECT_ID=$(grep -oE "projectId: '[a-f0-9-]+'" app.config.js 2>/dev/null | grep -oE "[a-f0-9-]+" || echo "")
    if [ -n "$NEW_PROJECT_ID" ] && [ "$NEW_PROJECT_ID" != "''" ] && [ "$NEW_PROJECT_ID" != "" ]; then
      EXISTING_PROJECT_ID="$NEW_PROJECT_ID"
      print_success "EAS プロジェクトID: $EXISTING_PROJECT_ID"
    else
      print_warning "EAS プロジェクトIDが設定されませんでした"
      echo "後で 'eas init' を実行してプロジェクトをリンクしてください"
    fi
  fi
fi

# eas.json の環境変数更新（親ディレクトリの .env.example から読み込み）
print_info "eas.json の環境変数を更新しています..."

if [ -f "eas.json" ] && [ -f "../.env.example" ]; then
  # .env.example から値を読み込む
  get_env_value() {
    local key=$1
    grep "^${key}=" ../.env.example 2>/dev/null | cut -d'=' -f2-
  }

  SUPABASE_URL=$(get_env_value "NEXT_PUBLIC_SUPABASE_URL")
  SUPABASE_PUBLISHABLE_KEY=$(get_env_value "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY")

  if [ -n "$SUPABASE_URL" ] && [ -n "$SUPABASE_PUBLISHABLE_KEY" ]; then
    # jq で eas.json を更新
    jq --arg url "$SUPABASE_URL" --arg key "$SUPABASE_PUBLISHABLE_KEY" '
      .build.development.env.SUPABASE_URL = $url |
      .build.development.env.SUPABASE_PUBLISHABLE_KEY = $key |
      .build["development-simulator"].env.SUPABASE_URL = $url |
      .build["development-simulator"].env.SUPABASE_PUBLISHABLE_KEY = $key |
      .build.preview.env.SUPABASE_URL = $url |
      .build.preview.env.SUPABASE_PUBLISHABLE_KEY = $key |
      .build.production.env.SUPABASE_URL = $url |
      .build.production.env.SUPABASE_PUBLISHABLE_KEY = $key
    ' eas.json > eas.json.tmp && mv eas.json.tmp eas.json

    print_success "eas.json の環境変数を更新しました"
  else
    print_warning ".env.example から Supabase の値を取得できませんでした"
  fi
else
  print_warning "eas.json または ../.env.example が見つかりません"
fi

# .env.example の更新（native用）
print_info "native/.env.example を更新しています..."

if [ -f ".env.example" ] && [ -f "../.env.example" ]; then
  SUPABASE_URL=$(get_env_value "NEXT_PUBLIC_SUPABASE_URL")
  SUPABASE_PUBLISHABLE_KEY=$(get_env_value "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY")

  if [ -n "$SUPABASE_URL" ]; then
    sed -i.bak "s|^EXPO_PUBLIC_SUPABASE_URL=.*|EXPO_PUBLIC_SUPABASE_URL=$SUPABASE_URL|" .env.example
    sed -i.bak "s|^EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=.*|EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$SUPABASE_PUBLISHABLE_KEY|" .env.example
    rm -f .env.example.bak
    print_success "native/.env.example を更新しました"
  fi
fi

echo ""

# =========================================
# 5. プッシュ通知設定
# =========================================
print_info "[5/5] プッシュ通知設定"

# 既存設定の確認
check_ios_push_configured() {
  # EAS credentials の出力から iOS push key の設定状況を確認
  local creds_output
  creds_output=$(eas credentials --platform ios --non-interactive 2>&1 || echo "")
  if echo "$creds_output" | grep -qi "push key"; then
    return 0
  fi
  return 1
}

check_android_push_configured() {
  # google-services.json の存在と app.config.js の設定を確認
  if [ -f "./google-services.json" ] && grep -q "googleServicesFile" app.config.js 2>/dev/null; then
    return 0
  fi
  return 1
}

# 設定状況を表示
echo ""
print_info "現在の設定状況を確認中..."

IOS_CONFIGURED=false
ANDROID_CONFIGURED=false

if check_ios_push_configured; then
  IOS_CONFIGURED=true
  print_success "iOS APNs: 設定済み"
else
  print_warning "iOS APNs: 未設定"
fi

if check_android_push_configured; then
  ANDROID_CONFIGURED=true
  print_success "Android FCM: 設定済み"
else
  print_warning "Android FCM: 未設定"
fi

echo ""

# 両方設定済みの場合
if [ "$IOS_CONFIGURED" = true ] && [ "$ANDROID_CONFIGURED" = true ]; then
  print_success "プッシュ通知は既に両プラットフォームで設定されています"
  printf "再設定しますか？ (y/N): "
  read RECONFIGURE
  RECONFIGURE=${RECONFIGURE:-n}
  if [ "$RECONFIGURE" != "y" ] && [ "$RECONFIGURE" != "Y" ]; then
    print_info "プッシュ通知設定をスキップしました"
    SETUP_PUSH="n"
  else
    SETUP_PUSH="y"
  fi
else
  printf "プッシュ通知を設定しますか？ (y/N): "
  read SETUP_PUSH
  SETUP_PUSH=${SETUP_PUSH:-n}
fi

if [ "$SETUP_PUSH" = "y" ] || [ "$SETUP_PUSH" = "Y" ]; then
  echo ""
  echo "設定するプラットフォームを選択してください:"
  echo "  1) iOS のみ"
  echo "  2) Android のみ"
  echo "  3) 両方"
  echo "  4) スキップ"
  echo ""
  printf "選択 (1-4): "
  read PLATFORM_CHOICE
  PLATFORM_CHOICE=${PLATFORM_CHOICE:-4}

  SETUP_IOS=false
  SETUP_ANDROID=false

  case "$PLATFORM_CHOICE" in
    1)
      SETUP_IOS=true
      ;;
    2)
      SETUP_ANDROID=true
      ;;
    3)
      SETUP_IOS=true
      SETUP_ANDROID=true
      ;;
    *)
      print_info "プッシュ通知設定をスキップしました"
      ;;
  esac

  # ===== iOS APNs 設定 =====
  if [ "$SETUP_IOS" = true ]; then
    echo ""
    print_info "===== iOS APNs 設定 ====="

    # 既に設定済みの場合はスキップオプションを表示
    if [ "$IOS_CONFIGURED" = true ]; then
      print_warning "iOS APNs は既に設定されています"
      printf "再設定しますか？ (y/N): "
      read RECONFIGURE_IOS
      RECONFIGURE_IOS=${RECONFIGURE_IOS:-n}
      if [ "$RECONFIGURE_IOS" != "y" ] && [ "$RECONFIGURE_IOS" != "Y" ]; then
        print_info "iOS APNs 設定をスキップしました"
        SETUP_IOS=false
      fi
    fi

    if [ "$SETUP_IOS" = true ]; then
      echo ""
      echo "iOS プッシュ通知には APNs キー（.p8 ファイル）が必要です。"
      echo ""
      echo "APNs キーの取得方法:"
      echo "  1. Apple Developer Portal (https://developer.apple.com) にログイン"
      echo "  2. Certificates, Identifiers & Profiles > Keys に移動"
      echo "  3. 「+」をクリックして新しいキーを作成"
      echo "  4. 「Apple Push Notifications service (APNs)」にチェック"
      echo "  5. キーをダウンロード（.p8 ファイル）"
      echo "  6. Key ID と Team ID をメモ"
      echo ""

      printf "APNs キーファイルのパス（.p8）を入力してください: "
      read APNS_KEY_PATH

      if [ -n "$APNS_KEY_PATH" ] && [ -f "$APNS_KEY_PATH" ]; then
        printf "Key ID を入力してください（10文字の英数字）: "
        read APNS_KEY_ID

        printf "Team ID を入力してください（10文字の英数字）: "
        read APNS_TEAM_ID

        if [ -n "$APNS_KEY_ID" ] && [ -n "$APNS_TEAM_ID" ]; then
          print_info "APNs キーを EAS にアップロードしています..."

          # eas credentials でAPNsキーをアップロード
          eas credentials:configure-push-key \
            --platform ios \
            --path "$APNS_KEY_PATH" \
            --key-id "$APNS_KEY_ID" \
            --team-id "$APNS_TEAM_ID" \
            --non-interactive 2>/dev/null && {
            print_success "APNs キーをアップロードしました"
          } || {
            print_warning "APNs キーのアップロードに失敗しました"
            echo "手動で設定してください: eas credentials"
          }
        else
          print_warning "Key ID または Team ID が入力されていません"
        fi
      elif [ -n "$APNS_KEY_PATH" ]; then
        print_warning "APNs キーファイルが見つかりません: $APNS_KEY_PATH"
      else
        print_info "iOS APNs 設定をスキップしました"
      fi
    fi
  fi

  # ===== Android FCM 設定 =====
  if [ "$SETUP_ANDROID" = true ]; then
    echo ""
    print_info "===== Android FCM 設定 ====="

    # 既に設定済みの場合はスキップオプションを表示
    if [ "$ANDROID_CONFIGURED" = true ]; then
      print_warning "Android FCM は既に設定されています"
      printf "再設定しますか？ (y/N): "
      read RECONFIGURE_ANDROID
      RECONFIGURE_ANDROID=${RECONFIGURE_ANDROID:-n}
      if [ "$RECONFIGURE_ANDROID" != "y" ] && [ "$RECONFIGURE_ANDROID" != "Y" ]; then
        print_info "Android FCM 設定をスキップしました"
        SETUP_ANDROID=false
      fi
    fi

    if [ "$SETUP_ANDROID" = true ]; then
      echo ""
      echo "Android プッシュ通知には Firebase Cloud Messaging (FCM) の設定が必要です。"
      echo ""
      echo "FCM 設定方法:"
      echo "  1. Firebase Console (https://console.firebase.google.com) にログイン"
      echo "  2. プロジェクトを作成または選択"
      echo "  3. Project Settings > General > Your apps で Android アプリを追加"
      echo "     - Package name: $ANDROID_PACKAGE"
      echo "  4. google-services.json をダウンロード"
      echo "  5. native/ ディレクトリに配置"
      echo ""

      printf "google-services.json のパスを入力してください（デフォルト: ./google-services.json）: "
      read FCM_JSON_PATH
      FCM_JSON_PATH=${FCM_JSON_PATH:-./google-services.json}

      if [ -f "$FCM_JSON_PATH" ]; then
        # native/google-services.json にコピー
        if [ "$FCM_JSON_PATH" != "./google-services.json" ]; then
          cp "$FCM_JSON_PATH" ./google-services.json
        fi
        print_success "google-services.json を配置しました"

        # app.config.js に googleServicesFile 設定を追加（存在しない場合）
        if ! grep -q "googleServicesFile" app.config.js 2>/dev/null; then
          print_info "app.config.js に FCM 設定を追加しています..."
          sed -i.bak "s/package: '$ANDROID_PACKAGE'/package: '$ANDROID_PACKAGE',\n      googleServicesFile: '.\/google-services.json'/" app.config.js
          rm -f app.config.js.bak
          print_success "app.config.js に googleServicesFile を追加しました"
        else
          print_success "app.config.js に既に googleServicesFile が設定されています"
        fi

        # FCM サーバーキーを EAS にアップロード
        echo ""
        echo "FCM サーバーキーの設定:"
        echo "  1. Firebase Console > Project Settings > Cloud Messaging"
        echo "  2. Cloud Messaging API (Legacy) の Server key をコピー"
        echo ""
        printf "FCM サーバーキーを設定しますか？ (y/N): "
        read SETUP_FCM_KEY
        SETUP_FCM_KEY=${SETUP_FCM_KEY:-n}

        if [ "$SETUP_FCM_KEY" = "y" ] || [ "$SETUP_FCM_KEY" = "Y" ]; then
          printf "FCM サーバーキーを入力してください: "
          read -s FCM_SERVER_KEY
          echo ""

          if [ -n "$FCM_SERVER_KEY" ]; then
            print_info "FCM サーバーキーを EAS にアップロードしています..."
            eas credentials:configure-push-key \
              --platform android \
              --fcm-server-key "$FCM_SERVER_KEY" \
              --non-interactive 2>/dev/null && {
              print_success "FCM サーバーキーをアップロードしました"
            } || {
              print_warning "FCM サーバーキーのアップロードに失敗しました"
              echo "手動で設定してください: eas credentials"
            }
          fi
        fi
      else
        print_warning "google-services.json が見つかりません: $FCM_JSON_PATH"
        echo "後で配置してください: native/google-services.json"
      fi
    fi
  fi

  echo ""
  print_success "プッシュ通知設定が完了しました"
else
  print_info "プッシュ通知設定をスキップしました"
  echo "後で設定する場合は以下のコマンドを実行してください:"
  echo "  eas credentials"
fi

echo ""

# =========================================
# 完了サマリー
# =========================================
echo ""
echo "========================================="
echo "   セットアップ完了"
echo "========================================="
echo ""

print_info "設定内容:"
echo "  - プロジェクト名: $PROJECT_NAME"
echo "  - Expo slug: $SLUG"
echo "  - iOS Bundle ID: $BUNDLE_ID"
echo "  - Android Package: $ANDROID_PACKAGE"
if [ -n "$EXISTING_PROJECT_ID" ]; then
  echo "  - EAS Project ID: $EXISTING_PROJECT_ID"
fi
echo ""

print_info "次のステップ:"
echo "  1. .env ファイルを作成: cp .env.example .env"
echo "  2. 開発サーバー起動: bun start"
echo "  3. 開発ビルド作成: bun run build-dev:ios または bun run build-dev:android"
echo ""

if [ "$SETUP_PUSH" != "y" ] && [ "$SETUP_PUSH" != "Y" ]; then
  print_info "プッシュ通知設定（後で設定する場合）:"
  echo "  iOS:     eas credentials を実行し、APNs キーをアップロード"
  echo "  Android: google-services.json を配置し、FCM サーバーキーを設定"
  echo "  詳細:    https://docs.expo.dev/push-notifications/overview/"
  echo ""
fi

if [ -n "$EXISTING_PROJECT_ID" ]; then
  print_info "プロジェクトURL:"
  echo "  EAS Dashboard: https://expo.dev/accounts/$EAS_USER/projects/$SLUG"
  echo ""
fi

print_success "セットアップが完了しました！"
