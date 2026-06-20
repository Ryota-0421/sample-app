# CLAUDE.md

## Language Settings
Claude Codeは日本語で説明や回答を行ってください。ただし、以下は英語のままとします：
- コード内のコメント（既存コードのスタイルに合わせる）
- コミットメッセージ（プロジェクトのルールに従う）
- 技術用語やコマンド名

## 要件定義書
- @docs/requirement/overview.md: プロジェクト概要
- @docs/requirement/features.md: 機能仕様
- @docs/requirement/screens.md: 画面仕様

## 実装方法
- @.claude/rules/frontend-implementation.md: フロントエンドの実装ルール
- @.claude/rules/backend-implementation.md: バックエンドの実装ルール

## コーディングルール
- @.claude/rules/2-typescript.md: TypeScript のルール
- @.claude/rules/3-react.md: React のルール
- @.claude/rules/4-nextjs.md: Next.js のルール
- @.claude/rules/6-prisma.md: Prisma のルール

## Essential Commands

```bash
# Setup & Dev
bun run setup          # Complete setup (DB, migrations, seeding)
bun dev                # Development server with HTTPS
bun dev:turbo          # Development with Turbopack

# Database
bun run db:up          # Start PostgreSQL container
bun run db:migrate     # Run migrations
bun run db:generate    # Generate Prisma client
bun run db:seed        # Seed with test data
bun run db:studio      # Database studio

# Code Quality
bun run typecheck      # Type checking
bun run lint:check     # Lint and format check (Biome)
bun run lint:fix       # Auto-fix lint issues
bun run test:unit      # Unit tests

# Build & Deploy
bun run build          # Production build
bun run dev-deploy     # Development deployment
bun run prod-deploy    # Production deployment
```

## Architecture Overview

### Monorepo Structure
- **Web App**: `/src` - Next.js 16 with App Router, Mantine UI
- **Native App**: `/native` - Expo 52 with React Native, Tamagui UI
- **API**: `/server` - tRPC v11 with type-safe procedures
- **Database**: `/prisma` - PostgreSQL with Prisma ORM

### Authentication System
Supabase Auth with server-side session cookies. tRPC authorization levels:
- `publicProcedure` - No auth required
- `userProcedure` - Authenticated users
- `adminProcedure` - Admin users only

### tRPC API Design
- **Domain-based routing**: `/server/router/[domain].ts`
- **Repository pattern**: `/server/repository/[table].ts`
- **Schema validation**: `/schema/[table].ts`
- **Development panel**: http://localhost:3000/api/trpc/panel

### Key Conventions
- **UTC timestamps**: Converted to local time in frontend using dayjs
- **Test accounts**: admin (`admin@if-tech.co.jp`), user (`user@if-tech.co.jp`)
- **Git branch**: `<NotionTaskID>-<description>`
- **Git commit**: `<type>: <description> (#<TaskID>)`
- **Biome**: 2-space indent, single quotes, no semicolons, 80 char width
- **Deployment**: Vercel auto-deploy from `main` (dev) and `release` (prod)

## Optional Features


## 依存セキュリティ (Bun Security Scanner)

`bun install` / `bun add` 時に Socket Security Scanner が自動で起動し、マルウェア・CVE・
サプライチェーン攻撃を検出する。詳細は @docs/setup/bun-security-scanner.md を参照。

- **Scanner**: `@socketsecurity/bun-security-scanner` (free mode、API key 不要)
- **設定**: `bunfig.toml` の `[install.security]` セクション
- **挙動**: fatal で install 即停止、warn は CI で install 失敗
- **`bun audit` との関係**: scanner = 水際（新規インストール時）、audit = 在庫点検（既存依存）

## ブラウザ操作・E2Eテスト
playwright-cli スキルを使用。Chrome DevTools MCPはパフォーマンス分析等の補助用途のみ。

## エラーモニタリング (Sentry)

詳細は @docs/setup/sentry-setup.md を参照。

- **組織 (org)**: `if-tech-ae`
- **Web プロジェクト**: `template-nextjs-rn-web` (DSN は Vercel 環境変数 `NEXT_PUBLIC_SENTRY_DSN` 一本で server/client 両用)
- **Native プロジェクト**: `template-nextjs-rn-native` (DSN は EAS secret `EXPO_PUBLIC_SENTRY_DSN`)
- **設定ファイル**: `src/instrumentation.ts` `src/instrumentation-client.ts` (Web), `native/app/_layout.tsx` (Native)
- **送信ポリシー**: 本番のみ有効 (`enabled: !!dsn && NODE_ENV==='production'`)、`sendDefaultPii: false`、`tracesSampleRate: 0.1` (本番)、Replay 無効
- **運用 skill**: `sentry-ops` — プロジェクト作成・コード統合・Issue 分析・改善提案を一貫支援。「Sentry入れたい」「最近のエラー教えて」「Sentry Issue確認」で起動

## 保守運用フェーズのワークフロー

リリース後の運用フェーズで使う主要skill。各skillは `/<skill名>` で起動可能。

### 1. インシデント対応 (`incident-triage`)
本番障害の初動対応。「障害が起きた」「本番でエラー」「ロールバックしたい」「ホットフィックスしたい」で起動。

**典型フロー**:
1. `/incident-triage` で事象特定 → 影響範囲調査 → 緊急度判定（P0〜P3）
2. 暫定対応の判断（ロールバック / ホットフィックス / 暫定回避 / 様子見）
3. ホットフィックスは `github-pr` skill のバグ修正モード（`-b`）で起票
4. `main` → `release` は `github-release-pr` skill
5. 恒久対応Issueは `github-issue` skill
6. P0/P1は `docs/postmortem/<日付>-<タイトル>.md` にポストモーテム作成

**やってはいけないこと**: 本番DB手動UPDATE/DELETE、無計画なschema mismatchロールバック、`--no-verify`、`release` への force push。

### 2. 依存関係更新 (`deps-update`)
ライブラリのバージョン更新。「依存を更新したい」「Next.js上げたい」「セキュリティパッチ」で起動。

**運用ペース**:
- patch: 月1回（`bun outdated` → 一括PR、自動マージ可）
- minor: 四半期（グループ単位でPR、要レビュー）
- major: 四半期〜半期（1ライブラリ1PR、計画フェーズ必須）
- セキュリティアラート: 即時対応

**重要ライブラリは単独PR**: `next`, `react`, `@prisma/*`, `@trpc/*`, `@supabase/*`, `@mantine/*`, `expo`, `zod`, `@tanstack/react-query`。

**native/ は専用フロー**: `npx expo install --fix` + `npx expo-doctor`。

**禁止**: `bun update --latest` の無計画実行（majorまで一気に上がる）、`--force` での peer 依存無視。

### 3. マイグレーション安全性チェック (`migration-safety-check`)
本番DB適用前のリスク検査。「マイグレーションをチェック」「ダウンタイム回避」「`prisma migrate deploy` 前確認」で起動。

**実行タイミング**: schema.prisma を変更したら **本番適用前に必ず実行**。

**🔴 即障害リスク（必ず段階適用）**:
- `ADD COLUMN ... NOT NULL`（DEFAULTなし）: NULL許容追加 → バックフィル → NOT NULL付与の3段階
- `DROP COLUMN`: コード参照削除デプロイ後に列削除の2段階
- `RENAME COLUMN/TABLE`: expand-and-contract（新列追加 → 両書き → 読替え → 旧削除）

**🟠 ロックリスク**: 型変更、`CREATE INDEX`（CONCURRENTLY なし）、外部キー追加（`NOT VALID` → `VALIDATE`に分割）。

**Prisma特有の罠**: 列名変更が `DROP + CREATE` に展開されデータ消失する。schema変更時は migration.sql を必ず目視確認。

**禁止**: 🔴リスクのまま本番直接適用、`prisma db push` の本番利用、`prisma migrate reset` の本番実行。

### 連携マップ
```
障害発生 → incident-triage → github-pr(-b) → github-release-pr → ポストモーテム
Sentry検知 → sentry-ops(Issue分析) → debugger/resolve-performance → github-pr(-b)
schema変更 → database → migration-safety-check → github-pr → 本番適用
定期メンテ → deps-update(patch/minor/major) → cleanup-unused → refactor-from-analysis
```

## 特記事項
- any/interface/enum禁止。型エラーは無視せずに解消。
- asもできるだけなくしてください。
