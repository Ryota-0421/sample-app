# Router

このディレクトリには、tRPC v11のルーター定義を格納しています。各ルーターはドメインごとに分割され、**権限階層構造**で整理された型安全なAPIエンドポイントを提供します。

## アーキテクチャ概要

### ディレクトリ構造
```
server/router/
├── index.ts       # メインルーター（全ルーターを統合）
├── xxx.ts        # ドメインごとのルーター（権限階層構造）
```

### 設計原則

1. **ドメイン駆動設計**: 各ルーターは特定のドメインに対応
2. **権限階層構造**: すべてのルーターを`public`/`user`/`admin`など認可階層で整理
3. **Repository パターン**: データアクセスロジックはRepositoryに委譲
4. **認証レベル**: 3段階のミドルウェアでアクセス制御
5. **型安全性**: Zodスキーマによる入力検証とTypeScriptの型推論

## 権限階層構造

すべてのルーターは以下の権限レベルでグループ化されています：

- **public**: 認証不要のエンドポイント
- **user**: 認証済みユーザー向けエンドポイント
- **admin**: 管理者権限が必要なエンドポイント

### 階層構造の例

```typescript
export const postRouter = router({
  public: router({
    feed: publicProcedure.query(/* ... */),
    recommendBySearch: publicProcedure.query(/* ... */)
  }),
  user: router({
    find: userProcedure.query(/* ... */),
    create: userProcedure.mutation(/* ... */),
    myList: userProcedure.query(/* ... */)
  }),
  admin: router({
    list: adminProcedure.query(/* ... */)
  })
})
```

### API呼び出し例

```typescript
// フロントエンド（Client Components）
import { clientApi } from '~/lib/trpc/client-api'

// Public API
clientApi.post.public.feed.useQuery({ page: 1 })

// User API
clientApi.post.user.find.useQuery(123)
clientApi.user.user.findMyUser.useQuery()

// Admin API
clientApi.post.admin.list.useQuery()
```

```typescript
// サーバーサイド（Server Components）
import { serverApi } from '~/lib/trpc/server-api'

const api = await serverApi()

// Public API
const posts = await api.post.public.feed({ page: 1 })

// User API
const post = await api.post.user.find(123)
const user = await api.user.user.findMyUser()

// Admin API
const allPosts = await api.post.admin.list()
```

## 認証ミドルウェア

### publicProcedure
認証不要のパブリックエンドポイント
```typescript
hello: publicProcedure.query(() => ({ msg: 'Hello World' }))
```

### userProcedure
認証済みユーザーのみアクセス可能
```typescript
list: userProcedure.query(async () => {
  return await postRepository.findMany()
})
```
自分のみのデータの場合は、userProcedureを使用してください。
```typescript
findMyUser: userProcedure.query(async ({ ctx: { userId } }) => {
  return await xxxRepository.findBy({ where: { id: userId } })
})
```
### adminProcedure
管理者権限を持つユーザーのみアクセス可能
```typescript
adminInfo: adminProcedure.query(({ ctx: { supabaseUser } }) => {
  return supabaseUser
})
```


### index.ts（メインルーター）
すべてのサブルーターを統合し、アプリケーション全体のAPIを定義

## 使用例

### クライアントからの呼び出し

```typescript
// React Componentでの使用例
import { api } from '~/lib/trpc/client'

function PostList() {
  const { data: posts } = api.post.list.useQuery()
  
  const createPost = api.post.create.useMutation({
    onSuccess: () => {
      // 成功時の処理
    }
  })
  
  return (
    // UIコンポーネント
  )
}
```

### Context（ctx）の活用

```typescript
// ユーザーIDの取得
userProcedure.mutation(async ({ ctx: { userId } }) => {
  // userIdは認証済みユーザーのID
})

// Supabaseユーザー情報の取得
userProcedure.query(({ ctx: { supabaseUser } }) => {
  // supabaseUserには完全なユーザー情報が含まれる
})
```

## 新しいルーターの追加方法

1. **ルーターファイルの作成（権限階層構造）**
```typescript
// server/router/example.ts
import { router } from '~/lib/trpc/trpc'
import { publicProcedure, userProcedure, adminProcedure } from '../middleware'
import type { inferProcedureOutput } from '@trpc/server'

// 権限レベルごとにルーターを分割
const publicRouter = router({
  list: publicProcedure.query(async () => {
    // 認証不要のエンドポイント
  })
})

const userRouter = router({
  find: userProcedure.query(async ({ ctx: { userId } }) => {
    // 認証済みユーザー向けエンドポイント
  }),
  create: userProcedure.mutation(async ({ input, ctx }) => {
    // ユーザー権限のmutation
  })
})

const adminRouter = router({
  delete: adminProcedure.mutation(async ({ input }) => {
    // 管理者権限のみのエンドポイント
  })
})

// 権限階層構造でエクスポート
export const exampleRouter = router({
  public: publicRouter,
  user: userRouter,
  admin: adminRouter
})
```

2. **クエリのみのリターン型の定義**
```typescript
// 権限階層を含めた型定義
export type ExampleListOutput = inferProcedureOutput<
  typeof exampleRouter.public.list
>
export type ExampleFindOutput = inferProcedureOutput<
  typeof exampleRouter.user.find
>
```
※mutation (create, update, delete)のリターン型作成・exportは不要です。

3. **メインルーターへの登録**
```typescript
// server/router/index.ts
import { exampleRouter } from './example'

export const appRouter = router({
  // 既存ルーター
  post: postRouter,
  user: userRouter,
  // 新規追加
  example: exampleRouter
})
```

4. **スキーマ定義**
```typescript
// schema/xxx.ts
import { z } from 'zod'

export const exampleSchema = z.object({
  // フィールド定義
})
```

## ベストプラクティス

1. **入力検証**: Zodスキーマを`/schema`に集約
2. **エラーハンドリング**: Repositoryレベルで統一的に処理
3. **認証チェック**: 適切なミドルウェアを選択
4. **命名規則**: RESTfulな命名（list, find, create, update, delete）
5. **型の再利用**: Repositoryの戻り値型を活用
6. **ログ出力**: デバッグ用のconsole.logは本番環境で削除

## 開発ツール

### tRPCパネル
開発環境では `http://localhost:3000/api/trpc/panel` でAPIエクスプローラーが利用可能

### 型の自動生成
`AppRouter`型がクライアントに自動的に提供され、完全な型安全性を実現


# レビュー観点
- prismaを直接叩いている場合はrepositoryに隠蔽する
- where条件を直接書いている場合はrepositoryに隠蔽する
- procedureでできる認可条件分岐をしない。procedureを分けてユーザー用、admin用のメソッドを2つ用意する
- 繰り返し処理はserviceに隠蔽する
- zodはschemaから作成した型をimportして使用してください。
- フロント用の返り値の型を定義してexportしているか