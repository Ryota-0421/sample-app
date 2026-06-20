---
name: resolve-performance
description: パフォーマンス問題を調査・分析し、ボトルネックの特定とインデックス追加を含む修正を実施します。「パフォーマンスを改善したい」「遅いクエリを修正したい」「パフォーマンス問題を解決したい」といったパフォーマンス改善に最適です。
---

# パフォーマンス問題解決スキル

このスキルは、Sentry・サーバーログ・Playwrightでのクエリログ確認から遅いAPIやクエリを特定し、最小限の修正で問題を解決します。

## いつ使用するか

- 「パフォーマンスを改善したい」
- 「遅いクエリを修正したい」
- 「パフォーマンス問題を解決したい」
- 「レスポンスが遅い」

## 問題の特定方法

パフォーマンス問題は以下から手動で特定します：

### 1. Sentry Performance
- 本番環境の遅いトランザクション、N+1クエリを `sentry-ops` skillで取得
- 「最近のエラー教えて」「Sentry Issue確認」で起動

### 2. サーバーログ（ローカル/dev環境）
ミドルウェアが以下を `console` に出力します（`server/middleware/performance.ts`、`prisma/middleware/queryPerformance.ts`、`prisma/middleware/queryLogger.ts`）：

```
API <path> [SLOW] 450ms          # 400ms以上
API <path> [VERY SLOW] 1200ms    # 1秒以上
🟡 SLOW QUERY: Post.findMany took 150ms        # 100ms以上
🔴 VERY SLOW QUERY: Post.findMany took 600ms   # 500ms以上
❌️  Potential N+1 detected: User.findUnique called 12 times
📊 [Query Executed] [Post.findMany] 2ms Index:❌  # インデックス未使用
```

### 3. Playwright で実行ログ確認
主要ページを Playwright で開いて上記ログを採取します。Index:❌ のクエリはインデックス追加候補。

## 事前確認

- `git status` の結果
- `git diff HEAD` の差分（特に直近の変更）

## スコープ

- `server/`
- `src/`
- `native/`
- `schema/`
- `util/`

## 実行ステップ

### 1. ボトルネックの特定
Sentry/ログから遅いエンドポイント・クエリを列挙する。

### 2. 修正計画
- N+1 → `select` で必要な関連だけ取得 / Prismaの `include` 見直し
- Index未使用 → `schema.prisma` に `@@index` 追加 → migrate
- 過剰な集計 → ページネーション・キャッシュ検討

### 3. 実装
最小限の修正で対処。スキーマ変更時は `migration-safety-check` skillでリスク確認。

### 4. 効果確認
Playwrightで再アクセスしてログを確認し、改善されているか検証。
