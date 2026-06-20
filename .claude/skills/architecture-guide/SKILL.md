---
name: architecture-guide
description: プロジェクトのアーキテクチャ、技術スタック、フォルダ構成を包括的に解説します。「アーキテクチャは？」「プロジェクト構造は？」「技術スタックは？」といった全体理解に最適です。
---

# アーキテクチャガイドスキル

このスキルは、プロジェクトのアーキテクチャ、技術スタック、ディレクトリ構造、データフローを包括的に解説します。

## いつ使用するか

- 「このプロジェクトのアーキテクチャを教えて」
- 「プロジェクト構造はどうなっている？」
- 「技術スタックは何を使っている？」
- 「データフローを説明して」
- 「認証の仕組みは？」
- 「フォルダ構成を教えて」
- 「新しく参加したので全体像を知りたい」

## 解説プロセス

### ステップ1: ドキュメント読み込み

```bash
# CLAUDE.md の Architecture Overview セクション
# README.md の Monorepo Structure セクション
# .cursor/rules/1_general.mdc
```

### ステップ2: ディレクトリ構造確認

```bash
ls -la src/
ls -la server/
ls -la prisma/
```

### ステップ3: 解説生成

以下の項目を網羅的に解説：

1. **Monorepo構成**
2. **技術スタック**
3. **レイヤー構造**
4. **ディレクトリ構成**
5. **データフロー**
6. **認証フロー**
7. **開発ワークフロー**

## アーキテクチャ解説テンプレート

```markdown
## プロジェクトアーキテクチャ

### 1. Monorepo構成

このプロジェクトはMonorepo構造を採用し、Web、Native、API、DBを単一リポジトリで管理しています。

| コンポーネント | 場所 | 技術 |
|------------|------|------|
| **Web** | `/src` | Next.js 16 + Mantine UI |
| **Native** | `/native` | Expo 52 + Tamagui UI |
| **API** | `/server` | tRPC v11 |
| **Database** | `/prisma` | PostgreSQL + Prisma ORM |

### 2. 技術スタック

#### フロントエンド
- **Framework**: Next.js 16（App Router）
- **UI Library**: Mantine 7
- **状態管理**: Zustand
- **フォーム**: React Hook Form + Zod
- **API Client**: tRPC Client

#### バックエンド
- **API**: tRPC v11
- **ORM**: Prisma
- **Database**: PostgreSQL
- **認証**: Supabase Auth

#### 開発ツール
- **言語**: TypeScript
- **Linter/Formatter**: Biome
- **テスト**: Bun Test（単体）、Playwright（E2E）
- **CI/CD**: GitHub Actions
- **デプロイ**: Vercel（Web）、EAS（Native）

### 3. レイヤー構造

```
┌─────────────────────────────────────────┐
│  Browser/Native App                     │
│  (React Components)                     │
└─────────────────┬───────────────────────┘
                  │ tRPC Client
                  ↓
┌─────────────────────────────────────────┐
│  tRPC Router                            │
│  - 認可チェック (Procedure)             │
│  - inputバリデーション (Zod)            │
└─────────────────┬───────────────────────┘
                  │
                  ↓
┌─────────────────────────────────────────┐
│  Service Layer (Optional)               │
│  - 複雑なビジネスロジック               │
│  - トランザクション処理                 │
└─────────────────┬───────────────────────┘
                  │
                  ↓
┌─────────────────────────────────────────┐
│  Repository Layer                       │
│  - DB操作のカプセル化                   │
│  - Prisma Client使用                    │
└─────────────────┬───────────────────────┘
                  │
                  ↓
┌─────────────────────────────────────────┐
│  Prisma ORM                             │
└─────────────────┬───────────────────────┘
                  │
                  ↓
┌─────────────────────────────────────────┐
│  PostgreSQL Database                    │
└─────────────────────────────────────────┘
```

### 4. ディレクトリ構成

#### Webアプリ（/src）
```
src/
├── app/                    # Next.js App Router
│   ├── [page]/             # 各ページディレクトリ
│   │   ├── page.tsx        # ページ（サーバーコンポーネント）
│   │   ├── layout.tsx      # レイアウト
│   │   ├── TodoList.tsx    # ページ固有のコンポーネント（アッパーキャメルケース）
│   │   └── useTodoAction.tsx # カスタムフック（キャメルケース）
│   └── api/                # API Routes（tRPCエンドポイント）
│       └── trpc/[trpc]/    # tRPC handler
├── components/             # 共有コンポーネント
├── hooks/                  # カスタムフック
└── const/                  # 定数定義
```

#### バックエンド（/server）
```
server/
├── router/                 # tRPC Router（コントローラー）
│   └── [domain].ts         # ドメインごとのルーター
├── repository/             # データアクセス層
│   └── [table].ts          # テーブルごとのリポジトリ
├── service/                # ビジネスロジック層
│   └── [domain].ts         # 複雑なロジック
├── middleware/             # tRPC ミドルウェア
│   ├── index.ts            # 認証・認可
│   ├── logging.ts          # ロギング
│   └── performance.ts      # パフォーマンス計測
└── lib/                    # ユーティリティ
    └── errors.ts           # エラークラス定義
```

#### スキーマ（/schema）
```
schema/
└── [table].ts              # zodバリデーションスキーマ
```

#### データベース（/prisma）
```
prisma/
├── schema.prisma           # Prismaスキーマ定義
├── migrations/             # マイグレーション履歴
└── seed.ts                 # シードデータ
```

### 5. データフロー

#### 一覧画面の例（Posts一覧）

```
[Browser]
  └→ PostList.tsx
      └→ clientApi.post.list.useQuery()
          ↓
[tRPC Client] (HTTP Request)
          ↓
[server/router/post.ts]
  └→ list: userProcedure
      ├→ 認可チェック（userProcedure）
      ├→ inputバリデーション（Zod）
      └→ postRepository.findMany()
          ↓
[server/repository/post.ts]
  └→ prisma.post.findMany({ orderBy: { createdAt: 'desc' } })
      ↓
[Prisma ORM]
  └→ SELECT * FROM posts ORDER BY created_at DESC
      ↓
[PostgreSQL]
      ↓
[Response] ← ← ← ← ← ← ← ←
```

#### フォーム送信の例（Post作成）

```
[Browser]
  └→ CreatePostForm.tsx
      └→ createPost.mutate(data)
          ↓
[tRPC Client] (HTTP Request)
          ↓
[server/router/post.ts]
  └→ create: userProcedure
      ├→ 認可チェック（userProcedure）
      ├→ inputバリデーション（postCreateSchema）
      └→ postRepository.create(input)
          ↓
[server/repository/post.ts]
  └→ prisma.post.create({ data: input })
      ↓
[Prisma ORM]
  └→ INSERT INTO posts (...)
      ↓
[PostgreSQL]
      ↓
[Response + トースト通知] ← ← ← ← ← ←
```

### 6. 認証フロー

```
[User Login]
  └→ Supabase Auth
      └→ JWT Token発行
          ↓
[middleware.ts]
  └→ SessionCookie発行
      └→ httpOnly, Secure, SameSite=Strict
          ↓
[tRPC Request]
  └→ server/middleware/index.ts
      ├→ Cookie検証
      ├→ JWT検証
      └→ ctx.userId, ctx.userRole設定
          ↓
[Procedure]
  ├→ publicProcedure: 認証不要
  ├→ userProcedure: 一般ユーザー以上
  └→ adminProcedure: 管理者のみ
          ↓
[Router処理]
```

### 7. エラーハンドリングフロー

```
[Backend Error]
  ├→ ValidationError (400)
  ├→ AuthenticationError (401)
  ├→ AuthorizationError (403)
  ├→ NotFoundError (404)
  ├→ ConflictError (409)
  └→ その他エラー (500)
      ↓
[tRPC] → TRPCError
      ↓
[Frontend: lib/trpc/client-api.tsx]
  └→ handleErrorByCode()
      ├→ UNAUTHORIZED → ログインページへリダイレクト
      ├→ FORBIDDEN → エラートースト + ホームへリダイレクト
      ├→ NOT_FOUND → エラートースト
      ├→ CONFLICT → エラートースト
      └→ その他 → エラートースト
```

### 8. 開発ワークフロー

#### セットアップ
```bash
bun run setup         # 完全セットアップ（DB含む）
bun run db:up         # PostgreSQL起動
bun run db:migrate    # マイグレーション実行
bun run db:seed       # シードデータ投入
```

#### 開発
```bash
bun dev               # 開発サーバー起動
bun run typecheck     # 型チェック
bun run lint:check   # Lintチェック
bun run test:unit     # 単体テスト
```

#### デプロイ
```bash
bun run build         # ビルド
bun run dev-deploy    # Development環境へデプロイ
bun run prod-deploy   # Production環境へデプロイ
```

### 9. 重要な設計原則

#### any型禁止
```typescript
// ❌ Bad
const data: any = await fetchData()

// ✅ Good
const data: UserListReturnType = await fetchData()
```

#### interface禁止 → type使用
```typescript
// ❌ Bad
interface User {
  id: string
  name: string
}

// ✅ Good
type User = {
  id: string
  name: string
}
```

#### tRPCローディング状態使用
```typescript
// ❌ Bad
const [isLoading, setIsLoading] = useState(false)

// ✅ Good
const { data, isLoading, isError } = clientApi.post.list.useQuery()
```

#### prisma直叩き禁止 → repository経由
```typescript
// ❌ Bad (in router)
await prisma.user.findMany()

// ✅ Good (in router)
await userRepository.findMany()
```

### 10. 詳細ドキュメント

より詳細な情報は以下を参照：

- **全体**: `CLAUDE.md`
- **セットアップ**: `README.md`
- **コーディング規約**: `AGENTS.md`
- **実装ルール**: `.cursor/rules/*.mdc`
- **技術仕様**: `docs/spec/*.md`
- **ガイドライン**: `docs/guideline/*.md`
```

## 新規参加者向けクイックスタート

```markdown
## クイックスタート（新規参加者向け）

### 1. 環境セットアップ
```bash
# リポジトリクローン
git clone [repository-url]
cd template_nextjs-reactnative

# 依存関係インストール + DB起動 + マイグレーション + シード
bun run setup
```

### 2. 開発サーバー起動
```bash
bun dev
# → http://localhost:3000
```

### 3. デモアカウント
const/testAccounts.tsを参照

### 4. 必読ドキュメント
1. `CLAUDE.md` - プロジェクト全体の指針（15分）
2. `.cursor/rules/2_task_frontend.mdc` - フロントエンド実装ルール（5分）
3. `.cursor/rules/2_task_backend.mdc` - バックエンド実装ルール（5分）
4. `docs/guideline/error-handling.md` - エラー処理（10分）

### 5. 最初のタスク
1. `src/app/posts/_components/posts.tsx` を読む（一覧画面の参考例）
2. `server/router/post.ts` を読む（APIの参考例）
3. 同じパターンで新しい機能を実装
```

## 注意事項

1. **包括的に解説**
   - 技術スタック、レイヤー構造、データフロー、認証フローをすべて説明

2. **図解を活用**
   - ASCII図やMermaid図で視覚的に説明

3. **具体例を提示**
   - データフローは実際のコード例で説明

4. **ドキュメントリンク**
   - 詳細情報へのパスを明示
