# バージョン管理・EOL記録

このプロジェクト（template-nextjs-native）で使用している主要コンポーネント・パッケージのバージョン状況、EOL（End of Life）情報、およびバージョンアップ方針をまとめる。

> **対象範囲**: Webアプリ（`/src` Next.js）、ネイティブアプリ（`/native` Expo）、スクレイパー（`/scrape`）、ローカル/CI/Vercel/Supabase 環境のバージョン整合性。

---

## コンポーネントバージョン台帳

| コンポーネント | 現在バージョン | 指定方法 | EOL / サポート終了 | 備考 |
|-------------|------------|--------|-----------------|--------|
| Bun（ローカル） | `latest`（mise管理） | `mise.toml` `bun = "latest"` | Bun独自サイクル（LTS概念なし） | :warning: **完全固定されていない**（再現性が低い） |
| Bun（Dockerfile） | 1（メジャーのみ） | `FROM oven/bun:1-alpine` | 同上 | :warning: **メジャーのみ固定**（マイナー以下が変動しうる） |
| Bun（CI: ci.yml） | mise経由（`latest`） | `jdx/mise-action@v2` | N/A | mise経由で取得 |
| Bun（CI: cd.yml） | `latest` | `oven-sh/setup-bun@v1`（`bun-version: 未指定`） | N/A | :warning: **ci.yml と取得経路が異なる**（cd.yml は AWS Terraform 用） |
| Node.js（ローカル） | `lts`（mise管理） | `mise.toml` `node = "lts"` | **Node.js 24 LTS: 2028年4月30日** | :warning: **完全固定されていない** |
| Next.js | 16.2.x（^16.2.0） | `package.json` `"next": "^16.2.0"` | メジャー2つ前まで保守（明確なEOLなし） | App Router 利用 |
| React（Web） | 19.1.x（^19.1.0） | `package.json` `"react": "^19.1.0"` | 最新メジャー | — |
| React（Native） | 18.3.1（完全固定） | `native/package.json` `"react": "18.3.1"` | — | :warning: **Web（19系）と不一致** |
| React Native | 0.76.9（完全固定） | `native/package.json` | サポート約6ヶ月（React Nativeリリースサポートポリシー） | Expo SDK 52 対応バージョン |
| Expo SDK | 52（`expo`: `~52.0.48`） | `native/package.json` | おおよそ1年（Expo SDKは概ね年1メジャー） | — |
| TypeScript | 5.8.x（^5.8.3） | `package.json` / `native/package.json` | 6ヶ月ごとに新版リリース | Web/Native 一致 |
| PostgreSQL（ローカル） | 18 | `docker-compose.yaml` `image: postgres:18` | **2030年11月頃**（PostgreSQL 18 コミュニティEOL予定） | — |
| PostgreSQL（CI） | タグなし（最新） | `ci.yml` `image: postgres`（タグ指定なし） | 同上 | :warning: **本番/ローカルと不整合**（タグ未指定で `latest` を取得） |
| PostgreSQL（本番: Supabase） | Supabase が管理（メジャーは選択可） | Supabase ダッシュボード | Supabase 側でメンテナンス | バージョンは Supabase ダッシュボードで確認 |
| Vercel（プラットフォーム） | N/A（マネージド） | `vercel.json` で `regions: ["hnd1"]` | N/A | Fluid Compute / Node.js 24 LTS デフォルト |
| Vercel CLI（ローカル/CI） | ^50.1.3 | `package.json` `devDependencies` | 後方互換あり（任意のタイミングで更新） | :warning: **最新は 52.x**（CLI は古め） |

---

## バージョン整合性マトリクス

ローカル・CI・Docker・本番（Vercel/Supabase）で同じバージョンが使われているかを確認するための表。

| ツール | ローカル | CI（ci.yml） | CI（cd.yml: AWS用） | Dockerfile | 本番（Vercel/Supabase） |
|-------|---------|------------|------------------|----------|--------------------|
| Bun | `latest`（mise） | mise経由（`latest`） | `setup-bun@v1`（バージョン未指定 = `latest`） | `oven/bun:1-alpine`（1系最新） | Vercel ビルド時の Node 経由（直接利用なし） |
| Node.js | `lts`（mise） | mise経由（`lts`） | mise未使用（Bunのみ） | Bun内包 | Vercel: Node.js 24 LTS（デフォルト） |
| PostgreSQL | **18**（docker-compose） | **未指定**（`image: postgres`） | **未指定**（`image: postgres`） | N/A | Supabase 側で管理 |
| Next.js | ^16.2.0 | 同左 | 同左 | 同左 | 同左 |

### 判明している不整合 / リスク

| # | 内容 | 影響 | 対処方針 |
|---|------|------|--------|
| 1 | `mise.toml` が `latest` / `lts` 指定で**完全固定されていない** | ローカル間／開発者間でバージョンがずれる可能性。再現性が低い | `bun = "x.y.z"` / `node = "x.y.z"` に固定する |
| 2 | Dockerfile が `oven/bun:1-alpine`（メジャーのみ） | 同イメージ Pull 時にマイナー/パッチが変わりうる | `oven/bun:x.y.z-alpine` に固定する |
| 3 | CI の PostgreSQL がタグ未指定（`image: postgres`） | 本番と異なるバージョンが起動し、CIで気付かない不具合が発生しうる | `image: postgres:18` に固定する（`ci.yml` / `deploy.yml` 両方） |
| 4 | GitHub Actions のバージョンが**SHA固定されていない** | アクション側でリリースが置き換わると挙動が変わる可能性 | `actions/checkout@<SHA> # v6.x.x` 形式で固定（推奨） |
| 5 | `actions/checkout` が `v3` と `v4` で混在 | 古いアクションは Node.js 16/20 ベースで遠からず非推奨化 | 全箇所 `v4` 以上に統一 |
| 6 | `oven-sh/setup-bun` が `v1`（cd.yml）と未使用（ci.yml の mise）で混在 | CI 経路が二系統あり、Bun 取得方法が不統一 | mise 経由に統一（`jdx/mise-action`）する |
| 7 | Mantine のメジャーが混在（`@mantine/core` 等は v7、`@mantine/form` は v8） | 互換性が壊れる可能性 | v8 に統一（`DatePickerInput`/`DatesProvider` 破壊的変更を確認） |
| 8 | Web と Native で React/Zod のメジャーが不一致（React 19 vs 18.3.1、Zod v4 vs v3） | スキーマや型を共有する箇所で齟齬が出やすい | Native 側の React Native / Expo SDK アップデートに合わせて段階的に揃える |
| 9 | `deploy.yml` のトリガーが `feat/aws_terraform` ブランチのまま | 通常の `main` / `release` で動作しない | 用途が AWS Terraform 用なので、削除 or トリガー見直し |
| 10 | `cd.yml` のトリガーが `test` ブランチのまま | 開発/本番デプロイで使用されない | 削除 or 用途を明確化（Vercel デプロイは Vercel 側のGit連携に統一） |
| 11 | Vercel CLI が `^50.1.3`（最新は 52.x） | 新機能・バグ修正の取り込み遅延 | `bun add -d vercel@latest` で更新 |

---

## アプリケーションパッケージ バージョン台帳

`package.json`（Web: ルート）／`native/package.json`／`scrape/package.json` の主要依存。npm パッケージに公式EOLはないが、メジャーバージョンのサポート状況を記録する。

### Web アプリ（`/src` ＋ `/server`）

#### フレームワーク・ランタイム

| パッケージ | 現在バージョン | 指定 | サポート状況 | 更新確認先 |
|----------|------------|----|-----------|---------|
| `next` | 16.2.x | `^16.2.0` | 最新メジャー | https://github.com/vercel/next.js/releases |
| `react` / `react-dom` | 19.1.x | `^19.1.0` | 最新メジャー | https://github.com/facebook/react/releases |
| `typescript` | 5.8.x | `^5.8.3` | 最新安定版（5.x） | https://github.com/microsoft/TypeScript/releases |
| `@typescript/native-preview` | dev preview | `^7.0.0-dev.20260314.1` | プレビュー版（`tsgo` 用） | https://github.com/microsoft/typescript-go |

#### データベース・ORM

| パッケージ | 現在バージョン | 指定 | サポート状況 | 更新確認先 |
|----------|------------|----|-----------|---------|
| `prisma` / `@prisma/client` | 7.x | `7` / `7` | 最新メジャー | https://github.com/prisma/prisma/releases |
| `@prisma/adapter-pg` | 7.2.x | `^7.2.0` | — | 同上 |
| `pg` | 8.16.x | `^8.16.3` | — | https://github.com/brianc/node-postgres/releases |

#### API・状態管理・スキーマ

| パッケージ | 現在バージョン | 指定 | サポート状況 | 更新確認先 |
|----------|------------|----|-----------|---------|
| `@trpc/*`（client/server/react-query） | 11.1.x | `^11.1.0` | 最新メジャー | https://github.com/trpc/trpc/releases |
| `@tanstack/react-query` | 5.74.x | `^5.74.3` | 最新メジャー | https://github.com/TanStack/query/releases |
| `zod` | 4.3.x | `^4.3.6` | 最新メジャー | https://github.com/colinhacks/zod/releases |
| `zustand` | 5.0.x | `^5.0.3` | 最新メジャー | https://github.com/pmndrs/zustand/releases |
| `superjson` | 2.2.x | `^2.2.2` | — | https://github.com/blitz-js/superjson/releases |

#### UI

| パッケージ | 現在バージョン | 指定 | サポート状況 | 更新確認先 |
|----------|------------|----|-----------|---------|
| `@mantine/core` / `dates` / `hooks` / `modals` / `notifications` | 7.17.x | `^7.17.4` | :warning: **v8 が最新**（v8 への移行は破壊的変更あり） | https://mantine.dev/changelog/ |
| `@mantine/form` | 8.3.x | `^8.3.1` | :warning: **他の Mantine パッケージ（v7）と不整合** | 同上 |
| `@tabler/icons-react` | 3.34.x | `^3.34.1` | — | https://github.com/tabler/tabler-icons/releases |
| `motion` | 12.34.x | `^12.34.0` | 最新メジャー | https://github.com/motiondivision/motion/releases |
| `leaflet` / `react-leaflet` | 1.9.4 / 5.0.0 | `^1.9.4` / `^5.0.0` | — | https://github.com/Leaflet/Leaflet/releases |

#### 外部サービス連携

| パッケージ | 現在バージョン | 指定 | 用途 |
|----------|------------|----|------|
| `@supabase/ssr` / `@supabase/supabase-js` | 0.6.1 / 2.49.x | `^0.6.1` / `^2.49.4` | 認証・DB（本番） |
| `@vercel/blob` | 2.0.x | `^2.0.0` | Blob Storage |
| `@vercel/edge-config` | 1.4.x | `^1.4.0` | Edge Config |
| `@ai-sdk/openai` / `@ai-sdk/react` / `ai` | 3.0.x / 3.0.x / 6.0.x | `^3.0.41` / `^3.0.118` / `^6.0.116` | AI SDK v6 |
| `ably` / `@ably/spaces` | 2.13.x / 0.4.x | `^2.13.0` / `^0.4.0` | リアルタイム |
| `resend` | 6.1.x | `^6.1.0` | メール送信 |
| `@aws-amplify/adapter-nextjs` / `aws-amplify` | 1.6.x / 6.15.x | `^1.6.12` / `^6.15.9` | Cognito 認証（オプション） |
| `@aws-sdk/client-cognito-identity-provider` | 3.962.x | `^3.962.0` | 同上 |

#### 開発ツール

| パッケージ | 現在バージョン | 指定 | 更新確認先 |
|----------|------------|----|---------|
| `@biomejs/biome` | 2.3.3（完全固定） | `2.3.3` | https://github.com/biomejs/biome/releases |
| `@playwright/test` | 1.51.x | `^1.51.1` | https://github.com/microsoft/playwright/releases |
| `lefthook` | 2.1.x | `^2.1.1` | https://github.com/evilmartians/lefthook/releases |
| `knip` | 5.88.x | `^5.88.1` | https://github.com/webpro-nl/knip/releases |
| `jscpd` | 4.0.x | `^4.0.8` | https://github.com/kucherenko/jscpd/releases |
| `vercel` | 50.1.x | `^50.1.3` | :warning: **最新は 52.x**（更新推奨） |

### ネイティブアプリ（`/native`）

| パッケージ | 現在バージョン | 指定 | サポート状況 |
|----------|------------|----|-----------|
| `expo` | 52.0.48 | `~52.0.48` | Expo SDK 52（おおむね 1 年サポート） |
| `react-native` | 0.76.9 | `0.76.9`（完全固定） | サポート約6ヶ月／Expo SDK 52 対応 |
| `react` / `react-dom` | 18.3.1 | `18.3.1`（完全固定） | :warning: **Web（19系）と不一致** |
| `tamagui` / `@tamagui/*` | 1.132.x | `^1.132.24` | — |
| `@trpc/*` | 11.1.0 | `11.1.0`（完全固定） | Web と一致 |
| `@tanstack/react-query` | 5.74.x | `^5.74.3` | Web と一致 |
| `zod` | 3.24.x | `^3.24.3` | :warning: **Web（v4）と不一致** |
| `zustand` | 5.0.x | `^5.0.3` | Web と一致 |
| `typescript` | 5.8.x | `^5.8.3` | Web と一致 |

> **Native EOLの考え方**: React Native と Expo SDK はリリースサイクルが短い。EOL対応というより「Expo SDKを年1回上げる」運用が現実的。

### スクレイパー（`/scrape`）

| パッケージ | 現在バージョン | 指定 | 用途 |
|----------|------------|----|------|
| `playwright` | 1.51.x | `^1.51.1` | スクレイピング本体 |
| `node-cron` | 3.0.x | `^3.0.3` | 定期実行 |

---

## GitHub Actions アクション バージョン台帳

| 利用箇所 | アクション | 現在指定 | 推奨 | Node.js互換 |
|---------|---------|---------|------|-----------|
| `ci.yml` | `actions/checkout` | `@v3` | :warning: `@v4` 以上（SHA固定推奨） | v3: Node 16（既に非推奨） |
| `ci.yml` | `jdx/mise-action` | `@v2` | `@v2` 最新（SHA固定推奨） | — |
| `ci.yml` | `actions/cache` | `@v4` | `@v4` 最新（SHA固定推奨） | Node 24 OK |
| `cd.yml` | `actions/checkout` | `@v3` | :warning: `@v4` 以上 | 同上 |
| `cd.yml` | `oven-sh/setup-bun` | `@v1` | :warning: `@v2` 以上（または mise 経由に統一） | — |
| `cd.yml` | `actions/cache` | `@v2` | :warning: `@v4` 以上 | v2: Node 16（既に非推奨） |
| `cd.yml` | `amondnet/vercel-action` | `@v20` | :warning: 第三者アクション（Vercel公式の Git 連携 or `vercel-action@v1` 系の検討） | — |
| `deploy.yml` | `actions/checkout` | `@v4` | `@v4` 最新（SHA固定推奨） | Node 24 OK |
| `deploy.yml` | `oven-sh/setup-bun` | `@v2` | `@v2` 最新（mise 経由に統一推奨） | — |
| `deploy.yml` | `aws-actions/configure-aws-credentials` | `@v4` | `@v4` 最新（SHA固定推奨） | — |
| `deploy.yml` | `hashicorp/setup-terraform` | `@v3` | `@v3` 最新（SHA固定推奨） | — |
| `deploy.yml` | `aws-actions/amazon-ecr-login` | `@v2` | `@v2` 最新 | — |
| `deploy.yml` | `docker/setup-qemu-action` / `setup-buildx-action` | `@v3` | `@v3` 最新 | — |
| `claude.yml` | `actions/checkout` | `@v4` | `@v4` 最新 | — |
| `claude.yml` | `anthropics/claude-code-action` | `@beta` | :warning: ベータタグ（安定版が出たら切り替え） | — |

> **Node.js 20 廃止予定（2026-06-02）**: GitHub が 2026年6月2日に Node.js 20 を廃止し Node.js 24 へ移行予定。`actions/cache@v2` や `actions/checkout@v3` は Node 16/20 ベースで既に非推奨。早めに `@v4` 以上へ更新すること。

---

## EOL確認サイト

| コンポーネント | 確認先 |
|-------------|------|
| 全般（一括確認） | https://endoflife.date/ |
| Node.js | https://endoflife.date/nodejs |
| PostgreSQL | https://endoflife.date/postgresql |
| Next.js | https://endoflife.date/nextjs |
| React | https://endoflife.date/react |
| React Native | https://github.com/reactwg/react-native-releases/blob/main/docs/support.md |
| Expo SDK | https://docs.expo.dev/versions/latest/ |
| Bun | https://github.com/oven-sh/bun/releases |
| Ubuntu（GitHub Actions runner） | https://endoflife.date/ubuntu |
| Vercel（プラットフォーム） | https://vercel.com/changelog |
| Supabase（プラットフォーム） | https://supabase.com/changelog |

---

## バージョンアップ判断基準

| タイミング | 対応 |
|----------|-----|
| EOL 6ヶ月前 | バージョンアップ作業を計画・着手開始 |
| EOL 3ヶ月前 | dev / preview 環境（Vercel Preview）での検証完了目標 |
| EOL 1ヶ月前 | production（Vercel本番）への適用完了目標 |
| セキュリティパッチ（Critical/High CVE） | 即時対応（1週間以内） |
| セキュリティパッチ（Medium以下） | 次のメンテナンスウィンドウで対応 |

---

## Dependabot による自動バージョン管理

`.github/dependabot.yml` を設定し、バージョン更新PRをGitHubが自動作成する運用にしている。

### 現状

```yaml
version: 2
updates:
  - package-ecosystem: "bun"
    directory: "/"
    schedule:
      interval: "daily"
```

| エコシステム | 対象 | スケジュール | 備考 |
|-----------|-----|-----------|-----|
| `bun` | ルート `/`（Webアプリ） | 毎日 | 設定済み :white_check_mark: |
| `bun` | `/native`（Expoアプリ） | — | :warning: **未設定** |
| `bun` | `/scrape`（スクレイパー） | — | :warning: **未設定** |
| `github-actions` | `.github/workflows/` | — | :warning: **未設定**（推奨：月次） |
| `docker` | Dockerfile の `FROM` | — | :warning: **未設定**（推奨：四半期） |

### 推奨される追加設定

```yaml
version: 2
updates:
  # Web（ルート）
  - package-ecosystem: "bun"
    directory: "/"
    schedule:
      interval: "weekly" # daily だとPRが多すぎる場合は weekly 推奨
    open-pull-requests-limit: 10

  # Native
  - package-ecosystem: "bun"
    directory: "/native"
    schedule:
      interval: "weekly"

  # Scraper
  - package-ecosystem: "bun"
    directory: "/scrape"
    schedule:
      interval: "weekly"

  # GitHub Actions（SHA固定運用と相性が良い）
  - package-ecosystem: "github-actions"
    directory: "/"
    schedule:
      interval: "monthly"

  # Dockerfile
  - package-ecosystem: "docker"
    directory: "/"
    schedule:
      interval: "monthly"
```

### CVE（セキュリティ脆弱性）検知

Dependabot security alerts を有効にすることで、CVEが発見された際にセキュリティアラートPRが自動作成される。
GitHub → Settings → Security → Dependabot alerts でオンにすること。

### PRのマージ判断基準

- CI（`ci.yml`）が通っていることを確認
- マイナー / パッチバージョンアップは基本マージOK
- メジャーバージョンアップは CHANGELOG / Migration Guide で破壊的変更を確認してからマージ
- Web ↔ Native で同一パッケージを使う場合は、両方を同じメジャーに揃える前提で対応

---

## Bun バージョンアップ方針

**更新頻度**: 四半期ごと（3ヶ月に1回）
**理由**: Bun はリリース頻度が高いため毎回追うのは非効率。

**セキュリティCVE が出た場合**: 随時対応（Critical/High CVE は1週間以内）

### 更新手順

1. https://github.com/oven-sh/bun/releases で最新の安定版を確認
2. 以下のファイルを同じバージョンに更新する：
   - `mise.toml`: `bun = "x.y.z"`（`latest` から完全固定へ移行する）
   - `Dockerfile`: `FROM oven/bun:x.y.z-alpine`（`1-alpine` から完全固定へ移行する）
   - `native/package.json` / `scrape/package.json` の `@types/bun` も合わせて確認
3. ローカルで `mise install` を実行して動作確認
4. `bun install` → `bun run build` → `bun run typecheck` → `bun test --ignore "src/test"` を実行
5. PRを作成して CI が通ることを確認してマージ

---

## Node.js バージョンアップ方針

**更新頻度**: 年次（LTS切り替えのタイミング）
**理由**: Node.js は偶数バージョンが LTS。Vercel のデフォルトランタイムも LTS に追従する。

### 現在のバージョンと次回アップグレード予定

| 現在 | EOL | 次バージョン | LTS開始 | 移行計画着手目安 |
|------|-----|-----------|--------|--------------|
| Node.js 24 LTS（mise: `lts`） | **2028年4月30日** | Node.js 26 | **2027年10月** | **2027年10月**（EOL 6ヶ月前） |

### 更新手順

1. https://nodejs.org/en/about/previous-releases で最新 LTS を確認
2. `mise.toml` の `node = "x.y.z"` を完全固定に更新
3. `mise install` でローカル動作確認
4. Vercel プロジェクト設定の Node.js バージョンも合わせて更新
5. PRを作成して CI が通ることを確認してマージ

---

## Next.js / React バージョンアップ方針

**更新頻度**: メジャーリリース時に評価（年1〜2回）
**判断基準**: Vercel が推奨する移行 codemod が提供されているかを確認してから着手。

### 更新手順

1. https://nextjs.org/docs/app/guides/upgrading で移行ガイドを確認
2. `bunx @next/codemod@latest <transform> .` で codemod を実行
3. `bun run typecheck` / `bun run build` / `bun test` が通ることを確認
4. Vercel Preview デプロイで E2E 検証
5. main マージ後、release ブランチへ展開

> 詳細は `vercel:next-upgrade` スキル（Skill）で対応する手順がある。

---

## React Native / Expo SDK バージョンアップ方針

**更新頻度**: Expo SDK の新メジャーリリースに追従（年1回程度）
**理由**: Expo SDK のサポート期間がおおむね1年であり、ネイティブモジュール群との互換性確保のため SDK 単位で揃える必要がある。

### 更新手順

1. https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/ で移行手順を確認
2. `cd native && bunx expo install expo@latest` を実行
3. `bunx expo install --fix` で関連パッケージを揃える
4. `bun run typecheck` を実行
5. `bun run start` で iOS / Android シミュレータで動作確認
6. EAS ビルドが通ることを確認してマージ

---

## PostgreSQL バージョンアップ方針

**更新頻度**: メジャーEOLに合わせて検討（数年に1回）
**現在**: PostgreSQL 18（ローカル `docker-compose.yaml` / Supabase）

### 更新手順（ローカル/CI）

1. `docker-compose.yaml` の `image: postgres:18` を新バージョンに更新
2. **`ci.yml` / `deploy.yml` の `image: postgres` を同じバージョンに固定**（現在タグ未指定なので合わせて修正）
3. ローカルで `bun run db:reset` → `bun run db:migrate` → `bun run db:seed` が成功することを確認

### 更新手順（本番: Supabase）

1. Supabase ダッシュボード → Settings → Infrastructure → Database version
2. メジャーバージョンアップは Supabase 側のメンテナンスウィンドウで実施される
3. 事前に dev プロジェクトで検証

---

## Vercel CLI バージョンアップ方針

**更新頻度**: 必要時（CLI の新機能を使うとき or 月次の dependabot PR 経由）
**現在**: `vercel ^50.1.3`（最新は 52.x）

### 更新手順

```bash
bun add -d vercel@latest
```

CLI 自体はビルドに影響しないが、`bun run dev-deploy` / `bun run prod-deploy` の挙動が変わる可能性があるため、ローカルで `vercel --version` を確認してから PR 化する。

---

## コンポーネント別アップグレード手順

- **Bun / Node.js**: 上記「Bunバージョンアップ方針」「Node.jsバージョンアップ方針」参照
- **Next.js**: 上記「Next.js / React バージョンアップ方針」参照（Skill: `vercel:next-upgrade`）
- **React Native / Expo SDK**: 上記「React Native / Expo SDK バージョンアップ方針」参照
- **PostgreSQL**: 上記「PostgreSQLバージョンアップ方針」参照
- **GitHub Actions**: 上記「GitHub Actions アクション バージョン台帳」のバージョンに合わせて更新

---

## TODO

- [ ] **mise.toml の完全固定**
  - `bun = "latest"` → `bun = "x.y.z"`
  - `node = "lts"` → `node = "24.y.z"`
- [ ] **Dockerfile の Bun を完全固定**
  - `FROM oven/bun:1-alpine` → `FROM oven/bun:x.y.z-alpine`（2箇所）
- [ ] **CI の PostgreSQL イメージを本番と同バージョンに固定**
  - `ci.yml` / `deploy.yml`: `image: postgres` → `image: postgres:18`
- [ ] **GitHub Actions の SHA固定**
  - `actions/checkout@v3` → `actions/checkout@<SHA> # v4.x.x`
  - `actions/cache@v2` → 同様に v4 以上で SHA 固定
  - `oven-sh/setup-bun@v1` → mise 経由に統一（`jdx/mise-action`）
- [ ] **Dependabot 設定の拡張**
  - `/native` と `/scrape` の追加
  - `github-actions` / `docker` エコシステムの追加
  - `daily` を `weekly` に見直し（PR ノイズ抑制）
  - GitHub → Settings → Security → Dependabot alerts を **手動でオン**にする（リポジトリ設定）
- [ ] **Mantine のメジャー統一**
  - `@mantine/core` 等を v8 に統一（`DatePickerInput` / `DatesProvider` 破壊的変更を確認）
- [ ] **Web / Native の React・Zod メジャー統一検討**
  - Native 側を Expo SDK の次メジャー更新タイミングで揃える
- [ ] **Vercel CLI の更新**
  - `bun add -d vercel@latest`（^50 → ^52）
- [ ] **不要 / 古い workflow の整理**
  - `cd.yml`（test ブランチのみで動作）の用途見直し
  - `deploy.yml`（AWS Terraform 用）が本番デプロイで使われているかの整理
- [ ] **EOL通知の仕組み作り（任意）**
  - Vercel / Supabase からのお知らせメール受信者を確認
  - 主要 OSS の Releases を Slack に流すなどの自動化検討
