---
name: sentry-ops
description: >-
  Sentryのセットアップから運用までを一貫して支援。CLIインストール・ログイン、Sentryプロジェクト作成、コードベース統合（Next.js / Expo）、Issue分析、改善提案・修正PR作成までを行う。「Sentry入れたい」「Sentryセットアップ」「Sentryプロジェクト作って」「Sentryのエラーを分析」「Sentry Issue確認」「最近のエラー教えて」「Sentryから改善提案」といった依頼に最適。
---

# Sentry 運用スキル (sentry-ops)

このスキルは Sentry の **導入から日常運用** までを一貫して支援します。

主な機能:

1. **CLI インストール & ログイン** — `sentry-cli` の導入と認証
2. **プロジェクト作成** — Sentry organization に新規プロジェクトを作成（Web / Native 個別対応）
3. **コードベース統合** — Next.js (`@sentry/nextjs`) / Expo (`@sentry/react-native`) の SDK 組み込み
4. **Issue 分析** — `sentry issue list/view/explain` で本番エラーを確認、Seer AI で根本原因を特定
5. **改善提案** — 取得した Issue を元にコード上のボトルネックを特定し、修正方針を提示・実装まで誘導

## いつ使用するか

| ユーザー発話例 | 想定モード |
|---|---|
| 「Sentry入れたい」「Sentryをセットアップしたい」 | Setup |
| 「Sentryのプロジェクトも作って」「Sentry PJ追加」 | Project Create |
| 「Next.jsにSentry組み込んで」「ExpoにSentry入れて」 | Code Integration |
| 「Sentryのエラー一覧見せて」「最近の本番エラーは？」 | Issue 分析 |
| 「このIssue直して」「Seerで原因分析して」 | 改善提案 |
| 「Sentry週次レポートまとめて」 | レポート |

## 前提：本プロジェクトのSentry構成

- **組織 (org)**: `if-tech-ae`（既存。新規 org の場合はユーザーに確認）
- **Web プロジェクト**: `template-nextjs-rn-web` (platform: `javascript-nextjs`)
- **Native プロジェクト**: `template-nextjs-rn-native` (platform: `react-native`)
- **環境変数**:
  - Web: `NEXT_PUBLIC_SENTRY_DSN` (server/client 両用), `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN`
  - Native: `EXPO_PUBLIC_SENTRY_DSN`, `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN`
- **既存設定ファイル**:
  - `src/instrumentation.ts`（server / edge init）
  - `src/instrumentation-client.ts`（client init）
  - `next.config.mjs`（`withSentryConfig` でラップ）
  - `native/app/_layout.tsx`（Expo の `Sentry.wrap`）

## 事前読み込みファイル・情報

実行前に必要に応じて以下を確認:

- `CLAUDE.md`（プロジェクト全体ルール）
- `package.json` / `native/package.json`（`@sentry/nextjs` `@sentry/react-native` の有無）
- `.env.example` / `native/.env.example`（DSN系変数の有無）
- `src/instrumentation.ts` / `src/instrumentation-client.ts`（Web init の現状）
- `native/app/_layout.tsx`（Native init の現状）
- `next.config.mjs`（`withSentryConfig` ラップの有無）

---

## モード 1: Setup（CLI インストール & ログイン）

### 1-1. sentry-cli のインストール確認

```bash
which sentry-cli || sentry --version 2>&1 | head -1
```

未インストールの場合のみ以下を実行（既にあれば再DLしない）:

```bash
curl https://cli.sentry.dev/install -fsS | bash
```

インストール後にバージョンを確認:

```bash
sentry --version
```

> **注意**: インストールスクリプトはネット接続が必要。社内プロキシ環境では事前に許可リスト登録が必要な場合あり。

### 1-2. ログイン状態の確認

```bash
sentry auth whoami 2>&1
```

未ログインの場合のみ以下をユーザーに案内（**Claude が直接 `sentry auth login` を実行しない**。インタラクティブな認証フローはユーザーのブラウザを開く必要があるため、ユーザーが自分で実行）:

```
未ログイン状態です。以下を実行してください：

! sentry auth login
（プロンプトに `! <command>` で打つとこのセッションで実行できます）
```

ログイン完了後 `sentry auth whoami` で再確認。

### 1-3. 組織・プロジェクトの確認

```bash
sentry org list --json
sentry project list <org-slug> --json
```

ユーザーが所属する org が複数ある場合はどれを使うか確認する。

---

## モード 2: Project Create（Sentry プロジェクト新規作成）

### 2-1. 既存プロジェクトの確認

```bash
sentry project list <org-slug> --json | jq '.data[] | {slug, platform}'
```

同名プロジェクトが既にあれば作成せず、そちらを利用する。

### 2-2. 用途の確認

ユーザーに `AskUserQuestion` で以下を確認:

- Web のみ / Native のみ / 両方
- Team は既存のものを使うか（`sentry team list <org>` で確認）

### 2-3. プロジェクト作成

```bash
# Web (Next.js)
sentry project create <org>/<project-slug> javascript-nextjs --team <team-slug> --json

# Native (Expo / React Native)
sentry project create <org>/<project-slug> react-native --team <team-slug> --json
```

**取得できる情報**: `dsn`, `id`, `slug`, `url`（プロジェクト設定ページ）

### 2-4. `.env.example` への自動書き込み

**取得済みで安全に共有できる値（DSN・org・project）は `Edit` ツールで `.env.example` に直接書き込む**。
DSN は **書き込み専用キー** なので公開しても致命的ではなく、チーム開発で「.env.example をコピーすればローカル動作」状態を維持するメリットが大きい。
**Auth Token のみ空のまま**（個人鍵・ローテーション必要なので Vercel/EAS secret 経由）。

#### Web (`.env.example`)

既存の `# Cognito` ブロックの直後に以下を追記:

```
# Sentry (Phase 1: Web)
NEXT_PUBLIC_SENTRY_DSN=<取得した web DSN>
# Source map upload 用 (build 時のみ使用)
SENTRY_ORG=<org-slug>
SENTRY_PROJECT=<web project slug>
# 認証トークン。Vercel env に Sensitive で登録する。ローカルは空で OK
SENTRY_AUTH_TOKEN=
```

#### Native (`native/.env.example`)

```
# Sentry (Phase 2: Native)
EXPO_PUBLIC_SENTRY_DSN=<取得した native DSN>
# Source map upload 用 (build 時のみ使用)
SENTRY_ORG=<org-slug>
SENTRY_PROJECT=<native project slug>
# EAS secret 経由で登録。ローカルは空で OK
SENTRY_AUTH_TOKEN=
```

書き込み後、ユーザーに次の作業を案内:

```
1. https://<org>.sentry.io/settings/auth-tokens/ で Organization Token を発行
   - スコープ: org:ci（Source Map Upload / Release Creation / Code Mappings）
2. Vercel: Project Settings → Environment Variables
   - NEXT_PUBLIC_SENTRY_DSN, SENTRY_ORG, SENTRY_PROJECT は .env.example の値をコピー
   - SENTRY_AUTH_TOKEN = <発行したトークン> （Sensitive にチェック）
3. EAS (Native の場合):
   - eas secret:create --scope project --name SENTRY_AUTH_TOKEN --value <token>
   - EXPO_PUBLIC_SENTRY_DSN は eas.json の env で参照される
```

---

## モード 3: Code Integration（コードベース統合）

### 3-1. 現状診断

以下を順に確認し、未導入なら追加・既導入ならスキップ:

| 確認項目 | コマンド・ファイル |
|---|---|
| Web SDK 依存 | `package.json` に `@sentry/nextjs` |
| Web instrumentation | `src/instrumentation.ts` `src/instrumentation-client.ts` |
| `next.config.mjs` のラップ | `withSentryConfig` の有無 |
| CSP の `connect-src` | `https://*.sentry.io https://*.ingest.sentry.io` を許可 |
| tRPC `onError` | `src/app/api/trpc/[trpc]/route.ts` |
| `global-error.tsx` | `Sentry.captureException` |
| Native SDK 依存 | `native/package.json` に `@sentry/react-native` |
| Native plugin | `native/app.config.js` の `plugins` |
| Native init | `native/app/_layout.tsx` の `Sentry.init` + `Sentry.wrap` |
| 環境変数雛形 | `.env.example` / `native/.env.example` の DSN系 |

### 3-2. 統合方針

**実装は必ず `planner` → `implementer` → `checker` のサブエージェントに委譲する**（CLAUDE.md / `.claude/rules/agent-workflow.md` 準拠）。

設計書を `docs/plan/sentry-web.md` `docs/plan/sentry-native.md` に出力 → implementer がコピペで動くレベルに具体化する。

### 3-3. Web (Next.js) 必須要件

- SDK バージョン: `@sentry/nextjs` v10 以降
- 配置: `src/instrumentation.ts`（server/edge dispatcher + init インライン）+ `src/instrumentation-client.ts`（client init）
- 共通設定:
  ```ts
  {
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    enabled: !!dsn && process.env.NODE_ENV === 'production',
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
    release: process.env.VERCEL_GIT_COMMIT_SHA,
    tracesSampleRate: process.env.VERCEL_ENV === 'production' ? 0.1 : 0.3,
    sendDefaultPii: false,
    beforeSend(event) { /* Authorization / Cookie scrubbing */ }
  }
  ```
- `next.config.mjs`: `export default withSentryConfig(withRoutes(nextConfig), { silent: !process.env.CI, widenClientFileUpload: true, disableLogger: true, automaticVercelMonitors: false })`
- CSP `connect-src` (dev/prod 両方): `https://*.sentry.io https://*.ingest.sentry.io` を追加
- Replay は **無効**（`integrations: []` または該当 integration を追加しない）
- tRPC: `fetchRequestHandler` の `onError` で `error.code === 'INTERNAL_SERVER_ERROR'` のみ送信（4xx は除外）
- `global-error.tsx` は既存 `console.error` を残しつつ `Sentry.captureException` を追加

### 3-4. Native (Expo) 必須要件

- SDK 追加: `cd native && npx expo install @sentry/react-native`（Expo SDK 互換版を自動解決）
- `native/app.config.js` (or `app.json`) の `plugins` 末尾に追加:
  ```js
  ['@sentry/react-native/expo', {
    organization: 'if-tech-ae',
    project: 'template-nextjs-rn-native',
    url: 'https://sentry.io/'
  }]
  ```
- `native/app/_layout.tsx`:
  ```ts
  import * as Sentry from '@sentry/react-native'

  Sentry.init({
    dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
    enabled: !!process.env.EXPO_PUBLIC_SENTRY_DSN && !__DEV__,
    tracesSampleRate: 0.1,
    sendDefaultPii: false,
  })

  function RootLayout() { /* 既存実装 */ }
  export default Sentry.wrap(RootLayout)
  ```
- 既存 `export { ErrorBoundary } from 'expo-router'` は残す（Expo Router 側の境界も維持）
- `native/eas.json` の `preview` / `production` profile の `env` で `SENTRY_AUTH_TOKEN` を EAS secret 参照に。

### 3-5. PII / セキュリティ要件

- `sendDefaultPii: false` を **必ず明示**（デフォルトで PII を送らない）
- `beforeSend` で `Authorization` / `Cookie` ヘッダーを削除
- DSN 未設定時はイベント送信されないこと（`enabled: !!dsn && ...`）
- ローカル開発・CI で誤送信されないこと（`NODE_ENV === 'production'` または `!__DEV__` 条件）

### 3-6. 検証

- `bun run typecheck` `bun run lint:check` がエラーゼロ
- DSN 未設定状態で `bun dev` / `bun run start:ios` が起動する
- DSN 設定後、preview 環境で `Sentry.captureMessage('test')` を一時挿入してイベント受信を確認 → 確認後 revert

---

## モード 4: Issue 分析

### 4-1. 最新の未解決 Issue 一覧

```bash
sentry issue list <org>/<project> \
  --query "is:unresolved" \
  --limit 10 \
  --json --fields shortId,title,priority,level,count,userCount,firstSeen,lastSeen,permalink \
  | jq '.'
```

**ポイント**:
- `priority` が `high` のものを優先確認
- `userCount` が多い Issue は影響範囲大
- `firstSeen` が直近リリース後なら回帰の可能性

### 4-2. Issue 詳細の確認

```bash
sentry issue view <PROJECT>-<NUMBER>
```

- スタックトレース
- 発生環境（環境変数・OS・ブラウザ）
- 影響ユーザー数・発生回数
- 関連 release / commit

### 4-3. Seer AI による根本原因分析

```bash
sentry issue explain <PROJECT>-<NUMBER>
```

Seer がスタックトレース + コードコンテキストから推定原因を返す。

### 4-4. 修正計画の取得

```bash
sentry issue plan <PROJECT>-<NUMBER>
```

Seer が修正パッチ案を提示。コードベース上の該当箇所と整合するか **必ず手元でも確認**（メモリと現状の乖離を考慮）。

### 4-5. パフォーマンス問題の確認

```bash
# 直近 24h の遅いトレース
sentry trace list <org>/<project> --period 24h --limit 10 --json

# 特定トレースの詳細
sentry trace view <trace-id>

# 特定トレース内のスパン
sentry span list <trace-id>
```

`tracesSampleRate` を上げているとトレース数が多い。サンプリング率と費用のトレードオフをユーザーに伝える。

---

## モード 5: 改善提案

### 5-1. 優先順位の決定

検出した Issue を以下の軸でランク付けし、ユーザーに提示:

| 軸 | 重み |
|---|---|
| `priority: high` | +3 |
| `userCount > 10` | +2 |
| `count > 100` | +1 |
| 直近 7 日以内の `firstSeen` | +2（回帰の可能性） |
| `level: error` 以上 | +1 |

上位 3-5 件を修正候補として提示。

### 5-2. コードベースとの突合

Seer の `plan` 結果と実コードの差分を確認:

1. スタックトレースのファイル・行番号を `Read` で開く
2. 該当関数の実装を確認
3. Seer の提案が現状と整合するか判定
4. 整合しない場合は手動で原因を再特定

### 5-3. 修正の進め方

| Issue 種別 | 推奨スキル |
|---|---|
| ロジックバグ | `debugger` サブエージェント → `github-pr` のバグ修正モード（`-b`） |
| パフォーマンス劣化 | `resolve-performance` skill |
| マイグレーション関連 | `migration-safety-check` skill で確認後に対処 |
| 本番ホットフィックス | `incident-triage` skill に切り替え |
| 単純な型・null チェック漏れ | `implementer` で直接修正 → `checker` |

### 5-4. 改善 PR の作成

修正実装後:

1. ローカルで `bun run typecheck` `bun run lint:check` `bun run test:unit`
2. `github-pr` skill でバグ修正 PR (`-b`) を作成
3. PR 説明に **Sentry Issue リンク**（`permalink`）を必ず含める
4. Sentry 側で当該 Issue の `Linked Issues` セクションに GitHub PR を関連付け（自動連携 integration があれば自動）

### 5-5. 修正後の Issue 操作

PR マージ → 本番デプロイ後、再発しないことを確認してから:

```bash
# Resolve（解決済みマーク）
sentry issue resolve <PROJECT>-<NUMBER>

# 再発しても無視したいなら Archive
sentry issue archive <PROJECT>-<NUMBER>
```

`In next release` で resolve すると Sentry が次の release で再発を検知する（推奨）。

---

## モード 6: 定期レポート

### 6-1. 週次サマリー生成例

```bash
# 直近 7 日の新規 Issue
sentry issue list <org>/<project> \
  --query "age:-7d is:unresolved" \
  --limit 20 \
  --json --fields shortId,title,priority,level,count,userCount

# Top crash issues
sentry issue list <org>/<project> \
  --query "is:unresolved level:fatal" \
  --limit 5 --json
```

### 6-2. レポート出力先

`docs/operation/sentry-weekly/<YYYYMMDD>.md` に Markdown でまとめる。**機密情報（DSN・auth token）は記載禁止**。permalink のみ。

---

## 注意事項

### 絶対にやらないこと

- **Auth Token をコミットする** — `.env.example` には書かず空のまま。Vercel / EAS の secret 経由でのみ設定。`.env*` は `.gitignore` 必須。
- DSN は書き込み専用キーなのでコミット OK。`.env.example` に直書きしてチーム共有可。
- **`sentry auth login` を Claude が直接実行する** — インタラクティブなブラウザ認証なのでユーザーが `! sentry auth login` で実行する。
- **`sentry project delete` を承認なく実行する** — destructive。必ず `AskUserQuestion` で確認。
- **`sentry trial start` を承認なく実行する** — 課金影響。必ず確認。
- **個人情報を含む event を Sentry に送信** — `sendDefaultPii: false` + `beforeSend` で scrubbing 必須。
- **`tracesSampleRate: 1.0` を本番で設定** — 無料枠 (5k events/月) 即超過。本番は `0.1` 以下推奨。
- **Replay を有効化** — 本プロジェクトは PII リスク・イベント量増のため不採用。

### 判断に迷ったら

- 削除・課金系のコマンドは必ずユーザー確認
- DSN 設定はコード側で `enabled: !!dsn` のガードを必ず入れる
- Issue の Resolve は本番反映 & 再発確認後に行う
- メモリ上の Sentry プロジェクト slug が古い可能性があるので、操作前に `sentry project list` で実在確認

### 連携するスキル

- `github-pr` — Sentry 起因の修正 PR（バグ修正モード `-b`）
- `incident-triage` — Sentry で検知した P0/P1 の本番障害対応
- `resolve-performance` — Sentry Performance で検出された遅いクエリの最適化
- `migration-safety-check` — マイグレーション起因のエラー対応時
- `github-issue` — Sentry Issue を GitHub Issue 化するとき
- `debugger` サブエージェント — Issue 詳細から原因深掘り
- `planner` / `implementer` / `checker` サブエージェント — コード統合フェーズの実装委譲

### Exit code の扱い

`sentry-cli` の exit code:

| 範囲 | 意味 | 対応 |
|---|---|---|
| 0 | 成功 | 続行 |
| 10-19 | 認証エラー | `! sentry auth login` をユーザーに依頼 |
| 20-29 | 入力エラー | コマンド引数を確認 |
| 30-39 | API エラー | 再試行・状況をユーザー報告 |
| 40-49 | 機能利用不可 | プラン制限の可能性、ユーザー確認 |
| 50-69 | 操作・コマンド固有エラー | stderr を確認 |

## 完了報告フォーマット

ユーザーへの最終報告:

```markdown
## Sentry 作業サマリー

- **モード**: Setup / Project Create / Code Integration / Issue 分析 / 改善提案 / レポート
- **対象**: Web / Native / 両方
- **実施内容**:
  - <箇条書きで具体的に>
- **作成・更新したファイル**:
  - <パス一覧>
- **作成した Sentry プロジェクト** (該当時):
  - org/slug: ...
  - DSN: ...（Vercel/EAS 環境変数に登録すること）
- **検出された Issue** (該当時):
  - #XXX-1: <タイトル> (priority/level/userCount)
- **次のアクション**:
  - <ユーザー側の作業 / 後続スキル呼び出し>
```
