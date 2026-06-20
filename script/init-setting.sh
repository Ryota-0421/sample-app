#!/bin/bash

# プロジェクト初期設定スクリプト
# 依存関係のインストール、環境変数の設定、プロジェクト名の変更を行う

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

# ヘッダー表示
clear
echo "========================================="
echo "   テンプレートプロジェクト初期設定"
echo "========================================="
echo ""

# gitリポジトリ名をデフォルトのプロジェクト名として取得
DEFAULT_PROJECT_NAME=$(basename "$(git rev-parse --show-toplevel 2>/dev/null)" 2>/dev/null || echo "")

# プロジェクト名の入力（package.jsonのname、slug）
if [ -n "$DEFAULT_PROJECT_NAME" ]; then
  printf "プロジェクト名（slug）を入力してください (デフォルト: $DEFAULT_PROJECT_NAME): "
  read PROJECT_NAME
  PROJECT_NAME=${PROJECT_NAME:-$DEFAULT_PROJECT_NAME}
else
  printf "プロジェクト名（slug）を入力してください (Enter でスキップ): "
  read PROJECT_NAME
fi

# アプリ名の入力（ヘッダー、タイトルなどの表示用）
printf "アプリ名（表示用）を入力してください (デフォルト: My App): "
read APP_NAME
APP_NAME=${APP_NAME:-My App}

echo ""

# データベース設定の入力（デフォルトはプロジェクト名）
DEFAULT_DB_NAME=${PROJECT_NAME:-template_nextjs_rn_db}
printf "データベース名を入力してください (デフォルト: $DEFAULT_DB_NAME): "
read DB_NAME
DB_NAME=${DB_NAME:-$DEFAULT_DB_NAME}

# ランダムなポート番号を生成（10000-65535）
DEFAULT_PORT=$((10000 + RANDOM % 55536))
printf "データベースポート番号を入力してください (デフォルト: $DEFAULT_PORT(ランダム値)): "
read DB_PORT
DB_PORT=${DB_PORT:-$DEFAULT_PORT}

echo ""

# 要件ドキュメントの初期化確認
printf "要件ドキュメント (docs/requirement/*.md) を初期化しますか？ (y/N): "
read INIT_DOCS
INIT_DOCS=${INIT_DOCS:-n}

echo ""
print_info "初期設定を開始します..."
echo ""

# 1. データベース設定の更新
print_info "データベース設定を更新しています..."

# docker-compose.yamlの更新
if [ -f "docker-compose.yaml" ]; then
  sed -i.bak "s/container_name: .*/container_name: \"$DB_NAME\"/" docker-compose.yaml
  sed -i.bak "s/POSTGRES_DB=.*/POSTGRES_DB=$DB_NAME/" docker-compose.yaml
  sed -i.bak "s/\"0.0.0.0:[0-9]*:5432\"/\"0.0.0.0:$DB_PORT:5432\"/" docker-compose.yaml
  rm -f docker-compose.yaml.bak
  print_success "docker-compose.yamlを更新しました (コンテナ名: $DB_NAME, DB名: $DB_NAME, ポート: $DB_PORT)"
fi

# .env.exampleの更新
if [ -f ".env.example" ]; then
  sed -i.bak "s|postgresql://postgres:password@localhost:[0-9]*/[^\"]*|postgresql://postgres:password@localhost:$DB_PORT/$DB_NAME|g" .env.example
  rm -f .env.example.bak
  print_success ".env.exampleを更新しました"
fi

# GitHub Actions CI/CDワークフローのポート更新
if [ -f ".github/workflows/ci.yml" ]; then
  sed -i.bak "s/- [0-9]*:5432$/- $DB_PORT:5432/" .github/workflows/ci.yml
  rm -f .github/workflows/ci.yml.bak
  print_success ".github/workflows/ci.ymlを更新しました (ポート: $DB_PORT)"
fi

if [ -f ".github/workflows/deploy.yml" ]; then
  sed -i.bak "s/- [0-9]*:5432$/- $DB_PORT:5432/" .github/workflows/deploy.yml
  rm -f .github/workflows/deploy.yml.bak
  print_success ".github/workflows/deploy.ymlを更新しました (ポート: $DB_PORT)"
fi

# 2. 依存関係のインストール
print_info "依存関係をインストールしています..."
bun i
print_success "依存関係のインストールが完了しました"

# 3. .envファイルの作成
if [ ! -f ".env" ]; then
  print_info ".envファイルを作成しています..."
  cp .env.example .env
  print_success ".envファイルを作成しました"
else
  print_info ".envファイルは既に存在します（スキップ）"
fi

# 4. Git hooksのセットアップ
print_info "Git hooksをセットアップしています..."
npx simple-git-hooks
print_success "Git hooksのセットアップが完了しました"

# 5. 要件ドキュメントの初期化
if [ "$INIT_DOCS" = "y" ] || [ "$INIT_DOCS" = "Y" ]; then
  print_info "要件ドキュメントを初期化しています..."

  # docs/requirement/*.md を空にする
  if [ -d "docs/requirement" ]; then
    for file in docs/requirement/*.md; do
      if [ -f "$file" ]; then
        > "$file"
        print_success "空にしました: $file"
      fi
    done
  fi

  # docs/review/* を削除
  if [ -d "docs/review" ]; then
    for file in docs/review/*; do
      if [ -f "$file" ]; then
        rm -f "$file"
        print_success "削除しました: $file"
      fi
    done
  fi

  # docs/spec/auth.md を削除
  if [ -f "docs/spec/auth.md" ]; then
    rm -f "docs/spec/auth.md"
    print_success "削除しました: docs/spec/auth.md"
  fi

  print_success "ドキュメントの初期化が完了しました"
else
  print_info "ドキュメントの初期化をスキップしました"
fi

# 6. プロジェクト名の更新
if [ -n "$PROJECT_NAME" ]; then
  print_info "プロジェクト名を更新しています..."
  if command -v jq >/dev/null 2>&1; then
    jq ".name = \"$PROJECT_NAME\"" package.json > package.json.tmp && mv package.json.tmp package.json
    # nativeディレクトリが存在する場合のみ
    if [ -d "native" ] && [ -f "native/package.json" ]; then
      jq ".name = \"$PROJECT_NAME\"" native/package.json > native/package.json.tmp && mv native/package.json.tmp native/package.json
    fi
    print_success "プロジェクト名を更新: $PROJECT_NAME"
  else
    print_error "jqがインストールされていません。手動でpackage.jsonのnameフィールドを変更してください"
  fi
else
  print_info "プロジェクト名の更新をスキップしました"
fi

# 7. アプリ名の更新（config.tsのPROJECT_NAME）
print_info "アプリ名を更新しています..."

# Web用config.ts
CONFIG_FILE="src/const/config.ts"
if [ -f "$CONFIG_FILE" ]; then
  sed -i.bak "s/export const PROJECT_NAME = '.*'/export const PROJECT_NAME = '$APP_NAME'/" "$CONFIG_FILE"
  rm -f "$CONFIG_FILE.bak"
  print_success "Webアプリのアプリ名を更新: $APP_NAME"
fi

# Native用config.ts（nativeディレクトリが存在する場合のみ）
if [ -d "native" ]; then
  NATIVE_CONFIG_FILE="native/const/config.ts"
  if [ -f "$NATIVE_CONFIG_FILE" ]; then
    sed -i.bak "s/export const PROJECT_NAME = '.*'/export const PROJECT_NAME = '$APP_NAME'/" "$NATIVE_CONFIG_FILE"
    rm -f "$NATIVE_CONFIG_FILE.bak"
    print_success "Nativeアプリのアプリ名を更新: $APP_NAME"
  fi
fi

# 8. VSCodeタイトルバーの色をランダムに変更
print_info "VSCodeのタイトルバー色をランダムに設定しています..."
VSCODE_SETTINGS=".vscode/settings.json"
if [ -f "$VSCODE_SETTINGS" ] && command -v python3 >/dev/null 2>&1; then
  RANDOM_COLOR=$(python3 -c "import random; print('#{:06x}'.format(random.randint(0, 0xFFFFFF)))")
  # 明るさに応じて前景色を決定
  FG_COLOR=$(python3 -c "
h='${RANDOM_COLOR#\#}'
r,g,b=int(h[0:2],16)/255,int(h[2:4],16)/255,int(h[4:6],16)/255
print('#1a1a1a' if 0.299*r+0.587*g+0.114*b>0.5 else '#e5e5e5')
")
  sed -i.bak "s/\"titleBar.activeBackground\": \".*\"/\"titleBar.activeBackground\": \"$RANDOM_COLOR\"/" "$VSCODE_SETTINGS"
  sed -i.bak "s/\"titleBar.activeForeground\": \".*\"/\"titleBar.activeForeground\": \"$FG_COLOR\"/" "$VSCODE_SETTINGS"
  sed -i.bak "s/\"titleBar.inactiveBackground\": \".*\"/\"titleBar.inactiveBackground\": \"$RANDOM_COLOR\"/" "$VSCODE_SETTINGS"
  sed -i.bak "s/\"titleBar.inactiveForeground\": \".*\"/\"titleBar.inactiveForeground\": \"$FG_COLOR\"/" "$VSCODE_SETTINGS"
  sed -i.bak "s/\"activityBarBadge.background\": \".*\"/\"activityBarBadge.background\": \"$RANDOM_COLOR\"/" "$VSCODE_SETTINGS"
  rm -f "$VSCODE_SETTINGS.bak"
  print_success "タイトルバー色を変更: $RANDOM_COLOR (前景: $FG_COLOR)"
else
  print_info "VSCode設定ファイルが見つからないかpython3が未インストールのためスキップしました"
fi

# 9. Codex / Claude Code skillsのインストール
printf "Codex / Claude Code skillsをインストールしますか？ (y/N): "
read INSTALL_SKILLS
INSTALL_SKILLS=${INSTALL_SKILLS:-n}

if [ "$INSTALL_SKILLS" = "y" ] || [ "$INSTALL_SKILLS" = "Y" ]; then
  print_info "Codex / Claude Code skillsをインストールしています..."
  npx skills add github:if-tech-system/template-nextjs-reactnative --skill "*" --agent codex claude-code --copy -y
  print_success "Codex / Claude Code skillsのインストールが完了しました"
else
  print_info "Codex / Claude Code skillsのインストールをスキップしました"
fi

echo ""
print_success "初期設定が完了しました！"
echo ""
print_info "設定内容:"
echo "  - プロジェクト名（slug）: ${PROJECT_NAME:-（変更なし）}"
echo "  - アプリ名（表示用）: $APP_NAME"
echo "  - コンテナ名: $DB_NAME"
echo "  - データベース名: $DB_NAME"
echo "  - データベースポート: $DB_PORT"
echo "  - CI/CDワークフロー: ポート番号を$DB_PORTに更新済み"
echo ""
print_info "次のステップ:"
echo "  1. .envファイルを確認して必要な環境変数を設定"
echo "  2. 不要な機能を削除する場合は 'bun run init:delete' を実行"
echo "  3. データベースをセットアップする場合は 'bun run setup' を実行"
