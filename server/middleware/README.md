# Middleware

このディレクトリには、tRPCのミドルウェア実装を格納しています。認証、認可、ロギングなどの横断的な処理を提供します。

## アーキテクチャ概要

### ミドルウェアの役割
- **認証処理**: Supabase Authとの連携によるユーザー認証
- **認可処理**: ロールベースのアクセス制御（RBAC）
- **ロギング**: リクエストパスのログ出力
- **コンテキスト拡張**: ユーザー情報をContextに追加

### ディレクトリ構造
```
server/middleware/
├── index.ts          # ミドルウェアのエクスポートと組み合わせ
├── supabaseAuth.ts   # Supabase認証ミドルウェア
└── logging.ts        # ロギングミドルウェア
```

## ミドルウェア詳細

### 認証レベル（Procedure）

#### 1. publicProcedure（認証不要）
パブリックアクセス可能なエンドポイント用

```typescript
export const publicProcedure = t.procedure.use(async ({ path, next, ctx }) => {
  console.log(`tRPC Request path: ${path}`)
  return next({ ctx })
})
```

**特徴:**
- 認証チェックなし
- リクエストパスのログ出力のみ
- すべてのユーザーがアクセス可能

**使用例:**
```typescript
hello: publicProcedure.query(() => ({ msg: 'Hello World' }))
```

#### 2. userProcedure（認証必須）
ログイン済みユーザーのみアクセス可能

```typescript
export const userProcedure = supabaseUserProcedure
```

**特徴:**
- Supabase認証による検証
- ユーザーIDとユーザー情報をContextに追加
- 未認証の場合は`UNAUTHORIZED`エラー

**Context拡張:**
```typescript
ctx: {
  userId: string          // ユーザーID
  supabaseUser: User      // Supabaseユーザー情報
}
```

**使用例:**
```typescript
findMyUser: userProcedure.query(async ({ ctx: { userId } }) => {
  return await userRepository.findUnique(userId)
})
```

#### 3. adminProcedure（管理者権限必須）
管理者ロールを持つユーザーのみアクセス可能

```typescript
export const adminProcedure = userProcedure.use(
  async ({ next, ctx: { userId } }) => {
    const user = await userRepository.findUnique(userId)
    if (user?.role !== $Enums.Role.ADMIN) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'You must be a Admin.'
      })
    }
    return next({ ctx: { userId } })
  }
)
```

**特徴:**
- userProcedureを拡張（認証済みが前提）
- データベースからロールを確認
- `ADMIN`ロールのみ通過

**使用例:**
```typescript
adminInfo: adminProcedure.query(({ ctx: { supabaseUser } }) => {
  return supabaseUser
})
```

## 実装ファイル詳細

### supabaseAuth.ts
Supabase認証との統合を担当

**処理フロー:**
1. Supabaseクライアントの作成
2. `getUser()`でセッション検証
3. 認証成功時：ユーザー情報をContextに追加
4. 認証失敗時：`UNAUTHORIZED`エラーをスロー

**エラーケース:**
- セッションが存在しない
- セッションが期限切れ
- ユーザー情報が取得できない

### logging.ts
リクエストロギング用の汎用ミドルウェア

```typescript
export const loggingMiddleware = t.middleware(async ({ path, next }) => {
  console.log(`tRPC Request path: ${path}`)
  return next()
})
```

**使用方法:**
必要に応じて個別のProcedureに適用可能

## Context（ctx）の構造

### publicProcedure
```typescript
{
  // 基本のContextのみ
}
```

### userProcedure
```typescript
{
  userId: string,        // Supabase認証ID
  supabaseUser: {        // Supabaseユーザー情報
    id: string,
    email: string,
    // その他のSupabaseユーザー属性
  }
}
```

### adminProcedure
```typescript
{
  userId: string,        // Supabase認証ID
  supabaseUser: {        // Supabaseユーザー情報
    id: string,
    email: string,
    // その他のSupabaseユーザー属性
  }
}
```

## 新しいミドルウェアの追加方法

### 1. カスタムミドルウェアの作成

```typescript
// server/middleware/rateLimit.ts
import { t } from '~/lib/trpc/trpc'
import { TRPCError } from '@trpc/server'

export const rateLimitMiddleware = t.middleware(async ({ path, next, ctx }) => {
  // レート制限のロジック
  const isLimited = await checkRateLimit(ctx.userId)
  
  if (isLimited) {
    throw new TRPCError({
      code: 'TOO_MANY_REQUESTS',
      message: 'Rate limit exceeded'
    })
  }
  
  return next({ ctx })
})
```

### 2. Procedureとの組み合わせ

```typescript
// 既存のProcedureと組み合わせ
export const rateLimitedProcedure = userProcedure.use(rateLimitMiddleware)

// または新規Procedureの作成
export const customProcedure = t.procedure
  .use(loggingMiddleware)
  .use(supabaseUserProcedure)
  .use(rateLimitMiddleware)
```

### 3. ルーターでの使用

```typescript
// server/router/example.ts
import { rateLimitedProcedure } from '../middleware'

export const exampleRouter = router({
  heavyOperation: rateLimitedProcedure
    .mutation(async () => {
      // 重い処理
    })
})
```

## ベストプラクティス

### 1. エラーハンドリング
適切なtRPCエラーコードを使用：
- `UNAUTHORIZED` - 認証エラー
- `FORBIDDEN` - 認可エラー
- `TOO_MANY_REQUESTS` - レート制限
- `INTERNAL_SERVER_ERROR` - サーバーエラー

### 2. パフォーマンス考慮
```typescript
// 必要な場合のみDBアクセス
export const optimizedAdminProcedure = userProcedure.use(
  async ({ next, ctx }) => {
    // キャッシュからロールチェック
    const cachedRole = await getCachedUserRole(ctx.userId)
    
    if (cachedRole === 'ADMIN') {
      return next({ ctx })
    }
    
    // キャッシュミスの場合のみDB確認
    const user = await userRepository.findUnique(ctx.userId)
    // ...
  }
)
```

### 3. ログ戦略
```typescript
// 環境に応じたログレベル
const isDev = process.env.NODE_ENV === 'development'

export const smartLoggingMiddleware = t.middleware(async ({ path, next }) => {
  if (isDev || path.includes('critical')) {
    console.log(`[${new Date().toISOString()}] tRPC: ${path}`)
  }
  
  const start = Date.now()
  const result = await next()
  
  if (isDev) {
    console.log(`${path} took ${Date.now() - start}ms`)
  }
  
  return result
})
```

### 4. Context拡張のベストプラクティス
```typescript
// 型安全なContext拡張
type ExtendedContext = {
  userId: string
  supabaseUser: User
  permissions?: string[]
  requestId?: string
}

export const extendedProcedure = userProcedure.use(
  async ({ next, ctx }): Promise<{ ctx: ExtendedContext }> => {
    const permissions = await getPermissions(ctx.userId)
    const requestId = generateRequestId()
    
    return next({
      ctx: {
        ...ctx,
        permissions,
        requestId
      }
    })
  }
)
```

## セキュリティ考慮事項

### 1. 認証トークンの検証
- Supabaseのセッション管理に依存
- JWTトークンの自動更新
- セキュアなCookie設定

### 2. ロールベースアクセス制御（RBAC）
- データベースレベルでロール管理
- ミドルウェアでの一貫した検証
- 最小権限の原則

### 3. レート制限
- API乱用の防止
- ユーザー/IPベースの制限
- 段階的な制限緩和

## トラブルシューティング

### よくあるエラーと対処法

#### 1. UNAUTHORIZED エラー
**原因:** セッションの期限切れ、無効なトークン
**対処:** クライアント側でのリフレッシュ処理

#### 2. ミドルウェアの実行順序
**注意:** ミドルウェアは定義順に実行される
```typescript
// 正しい順序
t.procedure
  .use(loggingMiddleware)      // 1. ログ
  .use(supabaseUserProcedure)  // 2. 認証
  .use(adminCheck)              // 3. 認可
```

#### 3. Context型エラー
**解決:** 型定義を明示的に指定
```typescript
type MyContext = {
  userId: string
  // 他のプロパティ
}

const myProcedure = t.procedure.use(
  async ({ next }): Promise<{ ctx: MyContext }> => {
    // 実装
  }
)