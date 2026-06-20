# Sentry セットアップ・運用ガイド

本プロジェクトは **Sentry** で本番エラーとパフォーマンスを集約します。
Web (Next.js) / Native (Expo) の両方に SDK が組み込まれており、開発時はノーオペ・本番のみ送信されます。

## 機能

- Web: `@sentry/nextjs` でエラー・トレース送信、Source Map upload、tRPC `INTERNAL_SERVER_ERROR` 連携、`global-error.tsx` 連携
- Native: `@sentry/react-native` で JS / native crash 送信、ネットワーク失敗のキャプチャ
- PII scrubbing (`Authorization` / `Cookie` ヘッダー削除)、Replay は無効
- DSN 未設定時は init がスキップされローカル開発を阻害しない

## 前提条件

```bash
# Sentry CLI のインストール
curl https://cli.sentry.dev/install -fsS | bash

# 認証 (ブラウザが開くのでフローに従う)
sentry auth login
sentry auth whoami  # ユーザーが表示されれば OK
```

## このプロジェクトの構成

| 項目 | 値 |
|---|---|
| 組織 (org) | `if-tech-ae` |
| Web プロジェクト | `template-nextjs-rn-web` (`javascript-nextjs`) |
| Native プロジェクト | `template-nextjs-rn-native` (`react-native`) |
| Region | US |
| Web init | `src/instrumentation.ts` (server/edge) + `src/instrumentation-client.ts` (client) |
| Native init | `native/app/_layout.tsx` の `Sentry.init` + `Sentry.wrap` |
| Build 連携 | `next.config.mjs` の `withSentryConfig`、`native/app.config.js` の `@sentry/react-native/expo` plugin |
| サンプリング率 | 本番 `tracesSampleRate: 0.1` / preview `0.3` |

## 環境変数

### Web (`.env.example` / Vercel)

| 変数 | 用途 | コミット |
|---|---|---|
| `NEXT_PUBLIC_SENTRY_DSN` | server / client 両用 DSN | OK (公開鍵) |
| `SENTRY_ORG` | source map upload | OK |
| `SENTRY_PROJECT` | source map upload | OK |
| `SENTRY_AUTH_TOKEN` | source map upload | **NG (空のまま)** |

### Native (`native/.env.example` / EAS)

| 変数 | 用途 | コミット |
|---|---|---|
| `EXPO_PUBLIC_SENTRY_DSN` | アプリにバンドル | OK (公開鍵) |
| `SENTRY_ORG` / `SENTRY_PROJECT` | source map upload | OK |
| `SENTRY_AUTH_TOKEN` | source map upload | **NG (EAS secret)** |

## 初回セットアップ手順

### 1. Auth Token 発行

https://if-tech-ae.sentry.io/settings/auth-tokens/ で `Create New Organization Token`

- **スコープ**: `org:ci` (Source Map Upload / Release Creation / Code Mappings)
- **名前**: `vercel-deploy` / `eas-build` など用途が分かるもの
- 発行されたトークンは**1度しか表示されない**ので即コピー

### 2. Vercel 環境変数登録

Project Settings → Environment Variables に Production / Preview スコープで追加:

```
NEXT_PUBLIC_SENTRY_DSN = <.env.example の値>
SENTRY_ORG             = if-tech-ae
SENTRY_PROJECT         = template-nextjs-rn-web
SENTRY_AUTH_TOKEN      = <発行したトークン>  ← Sensitive にチェック
```

### 3. EAS Secret 登録 (Native ビルドする場合)

```bash
cd native
eas secret:create --scope project --name SENTRY_AUTH_TOKEN --value <token>
```

`EXPO_PUBLIC_SENTRY_DSN` `SENTRY_ORG` `SENTRY_PROJECT` は `eas.json` の `env` で参照済みなので追加不要。

### 4. 動作確認

Preview デプロイ後、ブラウザで以下を実行してテストイベントを送信:

```bash
# tRPC 経由でテストエラー
curl https://<preview-url>/api/trpc/dev.errorTest.throw
```

Sentry の Issues に当該エラーが届けば成功。スタックトレースが minify 解除されていれば source map upload も OK。

## sentry-ops skill の使い方

`/sentry-ops` で起動。以下 6 モードを自然言語で切り替え:

### モード一覧

| ユーザー発話例 | モード | 主な動作 |
|---|---|---|
| 「Sentry入れたい」「Sentryセットアップ」 | **Setup** | CLI install / login の有無確認、未認証なら `! sentry auth login` を案内 |
| 「Sentry プロジェクト作って」 | **Project Create** | `sentry project create` で Web / Native 個別作成、DSN を `.env.example` に自動書き込み |
| 「Next.jsにSentry組み込んで」「ExpoにSentry入れて」 | **Code Integration** | `planner` → `implementer` → `checker` 委譲で SDK 統合 |
| 「最近のエラー教えて」「Sentry Issue確認」 | **Issue 分析** | `sentry issue list/view/explain` で未解決 Issue を取得、Seer AI で根本原因分析 |
| 「このIssue直して」 | **改善提案** | スタックトレースを Read で開き、修正方針を提示 → `github-pr -b` で修正PR |
| 「Sentry週次レポートまとめて」 | **定期レポート** | `docs/operation/sentry-weekly/<日付>.md` に Markdown 出力 |

### 典型ワークフロー

#### 新規プロジェクトに Sentry を初導入する場合

```
あなた: /sentry-ops Sentry入れたい
Claude: (Setup モード) sentry-cli の状況確認 → 未認証なら案内
あなた: ! sentry auth login   ← ブラウザでログイン
Claude: (Project Create モード) Web/Native の用途を確認 → 作成
        → DSN を .env.example に自動書き込み
        → Auth Token 発行と Vercel/EAS 登録手順を案内
あなた: (Vercel/EAS で環境変数登録)
Claude: (Code Integration モード) planner で設計書出力 → implementer で SDK 統合 → checker で品質チェック
```

#### 本番エラーを調査・修正する場合

```
あなた: /sentry-ops 最近のエラー教えて
Claude: (Issue 分析モード) sentry issue list で未解決 Issue を 10 件表示
        → priority/userCount/firstSeen でランク付け
あなた: PROJ-3 詳しく見て
Claude: sentry issue view → sentry issue explain で Seer AI 分析
あなた: 直して
Claude: (改善提案モード) スタックトレースから該当ファイル特定
        → debugger サブエージェントで修正案検討
        → implementer で実装 → checker で品質チェック
        → github-pr skill (-b) でバグ修正PR起票
```

### 連携する他の skill

| 起点 | 連携先 | 用途 |
|---|---|---|
| `sentry-ops` (改善提案) | `github-pr` (-b) | バグ修正 PR |
| `sentry-ops` (P0/P1 検知) | `incident-triage` | 障害対応に切り替え |
| `sentry-ops` (パフォーマンス劣化) | `resolve-performance` | 遅いクエリの最適化 |
| `sentry-ops` (Issue → タスク化) | `github-issue` | 恒久対応の Issue 化 |

## トラブルシューティング

### ローカルで Sentry にイベントが送信されてしまう

- `enabled: !!dsn && (VERCEL_ENV === 'production' || VERCEL_ENV === 'preview')` のガードで Vercel 環境のみ有効化されている設計
- `bun run build` をローカルで実行しても `VERCEL_ENV` は未定義のため送信されない（NODE_ENV 依存ではないため誤送信が起きにくい）
- それでもローカルから送信される場合: `VERCEL_ENV` を手動で `production` / `preview` に設定して起動している可能性。意図しない場合は環境変数を unset

### Source map upload が失敗する

```
SentryCliPluginError: HTTP 401: Authentication credentials were not provided
```

- `SENTRY_AUTH_TOKEN` が Vercel / EAS に未登録 or 失効
- スコープ不足 (`org:ci` 必須)
- 解決: 新規トークン発行 → 再登録

### CSP で Sentry への送信がブロックされる

```
Refused to connect to 'https://o4509712200040448.ingest.us.sentry.io/...' because it violates the following Content Security Policy directive
```

- `next.config.mjs` の dev/prod 両方の `connect-src` に `https://*.sentry.io https://*.ingest.sentry.io` が含まれているか確認

### 無料枠 (5k events/月) を超過しそう

- `instrumentation.ts` / `instrumentation-client.ts` の `tracesSampleRate` を 0.1 → 0.05 に下げる
- `beforeSend` でノイズ Issue を filter (例: 既知のサードパーティライブラリ起源)
- Sentry UI の Inbound Filters で IP / URL でフィルタ

## Sentry 側で必須の保護設定

DSN は公開鍵だが、**そのまま外部から悪意ある送信に使われる** リスクがある。
以下を Sentry プロジェクト側で必ず設定し、無料枠の枯渇・ノイズ汚染を防ぐ。

### Inbound Filters

Sentry プロジェクト設定 → **Inbound Filters** で以下を有効化:

- `localhost` のイベントを drop（ローカルの誤送信ガード）
- 既知の Web Crawler / Bot からのイベントを drop
- 必要に応じて内部 IP / staging 環境のイベントを drop
- ブラウザ拡張機能起源のエラー（`chrome-extension://` 等）を drop

設定 URL: https://if-tech-ae.sentry.io/settings/projects/template-nextjs-rn-web/filters/

Native プロジェクト: https://if-tech-ae.sentry.io/settings/projects/template-nextjs-rn-native/filters/

### Spike Protection

**有効化を強く推奨**（無料枠枯渇の保険）。短時間に異常なバーストが来た場合に
自動でドロップしてくれる。Project Settings → General Settings → Spike Protection。

### Rate Limit（Client Key 単位）

DSN ごとに rate limit を設定し、流出 DSN による無限送信を防ぐ。
プロジェクト単位で目安として **`100 events/min`** 程度を設定:

- Project Settings → Client Keys (DSN) → 対象 DSN の `Configure` → `Rate Limits`

### DSN ローテーション手順

DSN がリポジトリ外（個人ブログ等）に流出した場合の手順:

1. Sentry UI で Project Settings → Client Keys → 対象 DSN を **`Disable`**
2. 同画面で `Generate New Key` で新しい DSN を発行
3. Vercel / EAS の `NEXT_PUBLIC_SENTRY_DSN` / `EXPO_PUBLIC_SENTRY_DSN` を新 DSN に更新
4. Vercel: Production / Preview を再デプロイ
5. EAS: 次回 build 以降に反映（旧バンドルは旧 DSN だが手順 1 で disable 済み）
6. 旧 DSN の Disable 状態を確認できたら `Delete` で完全削除

### 月次 quota 確認

毎月、以下を確認して使用率と異常な急増を早期検知する:

- https://if-tech-ae.sentry.io/stats/ の `events count` と Quota Usage
- Project Settings → Subscription / Usage で残枠
- 想定を超える場合: `tracesSampleRate` を下げる、`beforeSend` でノイズ filter、Inbound Filters 強化

## やってはいけないこと

- **`SENTRY_AUTH_TOKEN` をコミットする** — `.env.example` には書かず Vercel / EAS の secret 経由で登録
- **本番で `tracesSampleRate: 1.0`** — 無料枠即超過
- **Replay を有効化** — 本プロジェクトは PII リスク・イベント量増のため不採用
- **Sentry プロジェクトを CLI で削除** — 過去 Issue が消える。`sentry-ops` skill は destructive コマンドで必ずユーザー確認を求める

## 参考

- skill 定義: `.claude/skills/sentry-ops/SKILL.md`
- 設定ファイル: `src/instrumentation.ts` `src/instrumentation-client.ts` `native/app/_layout.tsx`
- Sentry ダッシュボード: https://if-tech-ae.sentry.io/
