# Repository Guidelines

## Language Settings
- 説明や回答は日本語で行う。ただし以下は英語のまま：
  - コード内のコメント（既存コードのスタイルに合わせる）
  - コミットメッセージ（プロジェクトのルールに従う）
  - 技術用語やコマンド名

## Project Structure & Module Organization
- `src/app/` — Next.js App Router（コロケーションされたサーバーアクション付き）
- `src/components/` — 共有UIコンポーネント
- `src/theme/` — デザイントークン
- `src/hooks/` — 汎用カスタムフック
- `src/util/` — ヘルパー関数
- `src/const/` — 定数（アッパースネークケース）
- `server/` — tRPC ルーター、エッジハンドラ
- `server/router/` — ドメインごとのtRPCルーター
- `server/repository/` — Prismaリポジトリ
- `server/service/` — ビジネスロジック（複雑な場合のみ）
- `core/` — ビジネスロジックサービス
- `prisma/` — マイグレーション + 生成クライアント
- `schema/` — Zodバリデーションスキーマ
- `docs/` — プロダクト仕様書
- `e2e/` — Playwright E2Eテスト
- `native/` — Expo React Native アプリ
- `native/components/` — Native共有コンポーネント

## 要件定義書
- `docs/requirement/overview.md` — プロジェクト概要
- `docs/requirement/features.md` — 機能仕様
- `docs/requirement/screens.md` — 画面仕様

## Build, Test, and Development Commands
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
bun run test:e2e       # E2E tests (Playwright)

# Build & Deploy
bun run build          # Production build
bun run dev-deploy     # Development deployment
bun run prod-deploy    # Production deployment
```

## Authentication System
Supabase Auth with server-side session cookies. tRPC authorization levels:
- `publicProcedure` — No auth required
- `userProcedure` — Authenticated users
- `adminProcedure` — Admin users only
- Test accounts: admin (`admin@if-tech.co.jp`), user (`user@if-tech.co.jp`)

---

## TypeScript Rules (CRITICAL)

- **any 型は一切使用しない**
- **interface ではなく type** を使用（class を使わないため type に統一）
- **null ではなく undefined** を使用（例外: DB の NULL 値、外部 API）
- **Enum 禁止、Union 型**を使用（`type Language = 'Japanese' | 'English'`）
- **as もできるだけ使わない**。型アサーションは最小限に
- 定数は **as const satisfies** を使用（アッパースネークケース）
- Zod で入力スキーマを定義し、型安全性を確保
- `@ts-ignore` は最終手段のみ（理由コメント必須）

```tsx
// 定数の定義例
export const PLANS = [
  { value: 'ALL', label: '全て' },
  { value: 'FREE', label: '無料コンテンツ' },
] as const satisfies readonly { value: string; label: string }[]
```

### Biome コーディング規約
- インデント: 2スペース
- 引用符: シングルクォート
- セミコロン: なし
- 行の長さ: 80文字
- **ts/tsx 変更後は必ず `bun run typecheck` と `bun run lint:check` を実行**

---

## React Rules

- コンポーネントは **const で定義**（React.FC 不使用）
- ファイル名・コンポーネント名は**アッパーキャメルケース**
- 不要な `useState`/`useEffect` を避け、computed state を活用
- **イベントハンドラは `useCallback`、データ加工は `useMemo`**
- 二重クリック防止: Mantine `LoadingOverlay` を必ず実装
- Props ドリリングは 3 段階まで（超えたら Zustand）
- コンポーネント順序: import → type → 定数 → コンポーネント（変数/フック → 関数 → JSX）

### tRPC クライアント
- `useQuery` は取得のみ、`useMutation` は更新・削除
- 取得データを別の state に保存しない（`data` を直接使用）
- `isLoading` で LoadingOverlay を制御
- `src/app/api` は使用せず、`/server/router` の tRPC ルーターを利用

### Server Components vs Client Components
- **サーバーコンポーネント**: `'use client'` なし。`serverApi()` でデータ取得
- **クライアントコンポーネント**: `'use client'` 記載。`clientApi` でデータ取得
- `'use client'` は最小限に

### フォーム
- **React Hook Form + Zod** でバリデーション
- **Mantine UI** でスタイリング

---

## Next.js Rules

- **App Router** のみ使用（Pages Router 禁止）
- サーバーコンポーネントでのデータ取得を優先
- 複数の非同期処理は **Promise.all で並列取得**
- **window.location 厳禁** → `next/navigation` の `useRouter` / `redirect` を使用
- フレームワーク依存の `export default` はページコンポーネントのみ

```tsx
// Good: 並列取得
const [users, posts] = await Promise.all([
  caller.user.list(),
  caller.post.list(),
])
```

---

## React Native Rules

- **Expo Router** でファイルベースルーティング
- **tamagui UI** コンポーネントを優先使用
- 画面専用コンポーネント: `_ComponentName.tsx`（`_` プレフィックス必須、Expo Router のルート認識回避）
- 再利用コンポーネント: `native/components/`
- `React.memo`, `useMemo`, `useCallback` でパフォーマンス最適化
- 大きなリストは `FlatList` + `getItemLayout`
- **Zustand** でグローバル状態、**React Query** でサーバー状態
- tRPC クライアント `nativeApi` で API リクエスト
- すべてのインタラクティブ要素に `accessibilityLabel` を設定

---

## Prisma Rules

- Prisma model の型をそのまま利用（`import type { User } from '@prisma/client'`）
- **include ではなく select** で必要なデータのみ取得
- 複数テーブルの C/U/D は **Prisma Transaction 必須**
- トランザクション内で 1 件ずつ取得する処理は禁止
- Prisma enum: 型は `$Enums.Hoge`、値は `$Enums.Hoge`

---

## Backend Architecture

```
ミドルウェア → Router → （Service） → Repository → DB
```

### Router (`/server/router`)
- ドメインごとにファイル分割
- 認可レベルに応じた procedure（`publicProcedure` / `userProcedure` / `adminProcedure`）
- Zod でバリデーション

### Service (`/server/service`)
- 複雑なビジネスロジック
- トランザクション処理

### Repository (`/server/repository`)
- Prisma クライアントで DB 操作
- メソッド名は Prisma 準拠（`findMany`, `findUnique` 等）
- 引数・返り値は Prisma 自動生成型を利用

**詳細パターン**: API 実装時は `.agents/skills/dev-api/SKILL.md` を使用

---

## Frontend Architecture

### ディレクトリ構成
- **ページ**: `/src/app/[page]/page.tsx`（サーバーコンポーネント）
- **レイアウト**: `/src/app/[page]/layout.tsx`
- **ページ固有コンポーネント**: `/src/app/[page]/` 直下（アッパーキャメルケース）
- **ページ固有フック**: `/src/app/[page]/` 直下（`use` プレフィックス）
- **汎用コンポーネント**: `/src/components/`
- **汎用フック**: `/src/hooks/`

**詳細パターン**: ページ実装時は `.agents/skills/dev-page/SKILL.md` を使用

---

## Testing Guidelines

| 種類 | ツール | 配置場所 | 命名規則 |
|------|--------|---------|---------|
| 単体テスト | Bun Test | `/src/test` | `*.test.ts(x)` |
| E2Eテスト | Playwright | `/e2e` | `*.spec.ts` |

- **独立性**: 各テストは他のテストに依存しない
- **AAA パターン**: Arrange → Act → Assert
- **テスト名**: 日本語で明示（例: `未認証ユーザーは管理画面にアクセスできない`）
- テストアカウント: `const/testAccounts.ts`（`bun run db:seed` で自動作成）

---

## Implementation Workflow

実装時は以下の順序で進める：

1. **要件理解**: 要件定義書（`docs/requirement/`）を確認
2. **設計**: 影響範囲を分析、実装方針を決定
3. **実装**: schema → repository → router → frontend の順で層ごとに実装
4. **品質チェック**: `bun run typecheck` → `bun run lint:check` → `bun run lint:fix`
5. **レビュー**: 規約・セキュリティ・アーキテクチャを確認

### Codex Skills
- 反復ワークフローや詳細手順は `.agents/skills/*/SKILL.md` を優先して使用
- `.claude/skills/` は Claude 併用のため残す。`.agents/skills` は `.claude/skills` への symlink として管理
- 新規追加・更新は原則 `.agents/skills/` の `SKILL.md` / `references/` に寄せる
- 主な対応:
  - API実装: `.agents/skills/dev-api/SKILL.md`
  - ページ実装: `.agents/skills/dev-page/SKILL.md`
  - DB設計: `.agents/skills/database/SKILL.md`
  - 認証: `.agents/skills/dev-auth/SKILL.md`
  - エラーハンドリング: `.agents/skills/dev-error-handling/SKILL.md`
  - E2E: `.agents/skills/test-e2e/SKILL.md`
  - コードレビュー: `.agents/skills/check-code/SKILL.md`

### Quality Checklist（実装完了後に必ず確認）
- [ ] `bun run typecheck` — 型エラーなし
- [ ] `bun run lint:check` — Biome エラーなし
- [ ] `any` 型の使用なし
- [ ] `interface` / `enum` の使用なし
- [ ] `as` による型アサーション最小限
- [ ] 未使用変数・インポートなし
- [ ] 名前付きエクスポート使用（`export default` 禁止、ページ除く）
- [ ] イミュータブルパターン（`let`/`var` 禁止、空配列 push 禁止）

---

## Commit & Pull Request Guidelines
- Branch: `<NotionTaskID>-<description>`（例: `#TSK-208-fix-signup-flow`）
- Commit: `<type>: <description> (#<TaskID>)`
- PRs must include: short summary, testing notes, linked task ID, visuals for UI updates

---

## Reference Documents
- **要件定義書**: `docs/requirement/overview.md`, `features.md`, `screens.md`
- **詳細コーディングルール**: `.claude/rules/`（9ファイル）
- **Codex Skills**: `.agents/skills/`（反復ワークフロー・詳細手順の主導線）
- **tRPC 開発パネル**: http://localhost:3000/api/trpc/panel
- **Deployment**: Vercel auto-deploy from `main` (dev) and `release` (prod)
