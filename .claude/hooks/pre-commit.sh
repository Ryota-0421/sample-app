#!/bin/bash

# Claude Code pre-commit hook
# コミット前にテストを実行する

echo "🔍 Claude Code: コミット前テストを実行中..."

# プロジェクトルートに移動
cd "$(git rev-parse --show-toplevel)"

# 型チェックを実行
echo "📋 型チェックを実行中..."
if ! bun run typecheck; then
    echo "❌ 型エラーが見つかりました。修正してからコミットしてください。"
    exit 1
fi

# Biomeチェックを実行
echo "🧹 コードスタイルチェックを実行中..."
if ! bun run lint:check; then
    echo "❌ コードスタイルエラーが見つかりました。'bun run lint:fix'で自動修正するか、手動で修正してください。"
    exit 1
fi

# 単体テストを実行
echo "🧪 単体テストを実行中..."
if ! timeout 60 bun run test:unit --run; then
    echo "❌ テストが失敗しました。修正してからコミットしてください。"
    exit 1
fi

echo "✅ すべてのテストが通りました。コミットを続行します。"
exit 0