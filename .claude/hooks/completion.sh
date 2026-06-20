#!/bin/bash

# Claude Code completion hook (SessionEnd)
# セッション終了時に型チェックを実行し、エラーがあればレポートを生成する

# プロジェクトルートに移動
cd "$(git rev-parse --show-toplevel)"

# 型チェックを実行
echo "🔍 型チェックを実行中..."
if command -v bun &> /dev/null; then
    TYPE_CHECK_OUTPUT=$(bun run typecheck 2>&1)
    TYPE_CHECK_EXIT_CODE=$?

    if [ $TYPE_CHECK_EXIT_CODE -eq 0 ]; then
        echo "✅ 型チェック成功：エラーはありません"
        TYPECHECK_STATUS="成功"
    else
        echo "⚠️ 型エラーが検出されました"
        TYPECHECK_STATUS="エラーあり"

        # エラーレポートを生成
        ERROR_REPORT=".claude/type-errors-report.md"
        cat << EOF > "$ERROR_REPORT"
# 型エラー修正が必要です

以下の型エラーを修正してください：

\`\`\`typescript
$TYPE_CHECK_OUTPUT
\`\`\`

## 修正コマンド
1. エラーを確認: \`bun run typecheck\`
2. 修正後に再実行: \`bun run typecheck\`
EOF

        echo "📝 型エラーレポートを $ERROR_REPORT に保存しました"
    fi
else
    echo "⚠️ bunが見つかりません。型チェックをスキップします"
    TYPECHECK_STATUS="スキップ"
fi

# macOS通知を送信 + Cursorをアクティブ化
if command -v osascript &> /dev/null; then
    osascript -e 'tell application "Cursor" to activate'
    osascript -e 'tell application "System Events" to tell process "Cursor" to set frontmost to true'

    if [ "$TYPECHECK_STATUS" = "エラーあり" ]; then
        osascript -e 'display notification "型エラーが検出されました" with title "Claude Code" subtitle "型チェックエラー" sound name "Basso"'
    else
        osascript -e 'display notification "タスクが完了しました" with title "Claude Code" subtitle "処理終了" sound name "Hero"'
    fi
fi

exit 0
