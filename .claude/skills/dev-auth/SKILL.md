---
name: auth-implementation
description: Supabase Auth + tRPC procedureを使った認証・認可機能の実装を専門的に支援します。「認証機能を実装したい」「管理者専用APIの作り方は？」「procedureの使い分けは？」といった実装支援に最適です。
---

# 認証・認可実装スキル

このスキルは、Supabase Auth + tRPC procedureを使った認証・認可機能の実装を専門的に支援します。

## いつ使用するか

- 「認証機能を実装したい」
- 「管理者専用APIの作り方は？」
- 「procedureの使い分けは？」
- 「ログイン/ログアウトの実装方法は？」
- 「権限チェックの実装は？」
- 「セッション管理の仕組みは？」

## 認証システム概要

このプロジェクトは、Supabase AuthとtRPCを組み合わせた認証システムを採用しています：

1. **Supabase Auth**: 認証フロー（ログイン、ログアウト）
2. **Middleware**: セッションCookie管理
3. **tRPC Procedure**: 認可レベル制御

## 参照ドキュメント

| ドキュメント | 用途 |
|------------|------|
| docs/spec/auth.md | 認可仕様（最優先） |
| 2_task_backend.mdc | バックエンド実装ルール |
| CLAUDE.md | 認証セクション |

## Procedureの使い分け

| Procedure | 権限要件 | 用途 | ctx.userId | ctx.userRole |
|-----------|----------|------|-----------|-------------|
| publicProcedure | なし | 未認証ユーザーもアクセス可能 | undefined | undefined |
| userProcedure | 認証済み | 一般ユーザー以上 | string | 'user' または 'admin' |
| adminProcedure | 管理者権限 | 管理者のみ | string | 'admin' |

詳細は`docs/spec/auth.md`を参照。

## 実装パターン

### 1. ログイン実装（フロントエンド）

#### src/app/signin/_component/SigninForm.tsx
```typescript
'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Button, TextInput, PasswordInput, Stack } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { useForm } from 'react-hook-form'
import { useRouter } from 'next/navigation'
import { supabase } from '~/lib/supabase/client'
import { signinSchema, type SigninSchema } from '~/schema/auth'

export function SigninForm() {
  const router = useRouter()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SigninSchema>({
    resolver: zodResolver(signinSchema),
  })

  const onSubmit = async (data: SigninSchema) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    })

    if (error) {
      notifications.show({
        title: 'エラー',
        message: 'ログインに失敗しました',
        color: 'red',
      })
      return
    }

    notifications.show({
      title: '成功',
      message: 'ログインしました',
      color: 'green',
    })

    router.push('/')
    router.refresh()  // セッション更新
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Stack gap="md">
        <TextInput
          label="メールアドレス"
          type="email"
          {...register('email')}
          error={errors.email?.message}
        />
        <PasswordInput
          label="パスワード"
          {...register('password')}
          error={errors.password?.message}
        />
        <Button type="submit">ログイン</Button>
      </Stack>
    </form>
  )
}
```

### 2. ログアウト実装（フロントエンド）

```typescript
import { supabase } from '~/lib/supabase/client'
import { useRouter } from 'next/navigation'

export function useLogout() {
  const router = useRouter()

  const logout = async () => {
    await supabase.auth.signOut()
    router.push('/signin')
    router.refresh()
  }

  return { logout }
}
```

### 3. ユーザー情報取得（フロントエンド）

```typescript
'use client'

import { useEffect, useState } from 'react'
import { supabase } from '~/lib/supabase/client'
import type { User } from '@supabase/supabase-js'

export function useUser() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const getUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      setUser(user)
      setLoading(false)
    }

    getUser()

    // セッション変更を監視
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  return { user, loading }
}
```

### 4. 公開API（認証不要）

#### server/router/post.ts
```typescript
import { router, publicProcedure } from '~/server/trpc'
import { postRepository } from '~/server/repository/post'

export const postRouter = router({
  // 未認証ユーザーもアクセス可能
  list: publicProcedure.query(async () => {
    return await postRepository.findMany({
      where: { published: true },  // 公開済みのみ
      orderBy: { createdAt: 'desc' },
    })
  }),
})
```

### 5. 認証必須API（一般ユーザー）

```typescript
import { router, userProcedure } from '~/server/trpc'
import { postRepository } from '~/server/repository/post'
import { postCreateSchema } from '~/schema/post'

export const postRouter = router({
  // 認証必須（一般ユーザー以上）
  create: userProcedure
    .input(postCreateSchema)
    .mutation(async ({ input, ctx }) => {
      return await postRepository.create({
        ...input,
        authorId: ctx.userId,  // ctx.userIdが必ず存在
      })
    }),

  // 自分の投稿のみ取得
  myPosts: userProcedure.query(async ({ ctx }) => {
    return await postRepository.findMany({
      where: { authorId: ctx.userId },
      orderBy: { createdAt: 'desc' },
    })
  }),
})
```

### 6. 管理者専用API

```typescript
import { router, adminProcedure } from '~/server/trpc'
import { userRepository } from '~/server/repository/user'
import { NotFoundError } from '~/server/lib/errors'
import { z } from 'zod'

export const userRouter = router({
  // 管理者のみアクセス可能
  list: adminProcedure.query(async () => {
    return await userRepository.findMany()
  }),

  delete: adminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ input }) => {
      const user = await userRepository.findUnique(input.id)
      if (!user) {
        throw new NotFoundError('ユーザー')
      }

      return await userRepository.delete(input.id)
    }),
})
```

### 7. 所有者チェック（自分のリソースのみ編集可能）

```typescript
import { router, userProcedure } from '~/server/trpc'
import { postRepository } from '~/server/repository/post'
import { postUpdateSchema } from '~/schema/post'
import { NotFoundError, AuthorizationError } from '~/server/lib/errors'

export const postRouter = router({
  update: userProcedure
    .input(postUpdateSchema)
    .mutation(async ({ input, ctx }) => {
      const post = await postRepository.findUnique(input.id)
      if (!post) {
        throw new NotFoundError('投稿')
      }

      // 所有者チェック（管理者は除外）
      if (post.authorId !== ctx.userId && ctx.userRole !== 'admin') {
        throw new AuthorizationError('この投稿を編集する権限がありません')
      }

      return await postRepository.update(input.id, {
        title: input.title,
        content: input.content,
      })
    }),
})
```

### 8. 複雑な権限チェック（カスタムロジック）

```typescript
import { router, userProcedure } from '~/server/trpc'
import { postRepository } from '~/server/repository/post'
import { teamRepository } from '~/server/repository/team'
import { AuthorizationError } from '~/server/lib/errors'
import { z } from 'zod'

export const postRouter = router({
  updateTeamPost: userProcedure
    .input(z.object({ postId: z.string().uuid(), teamId: z.string().uuid() }))
    .mutation(async ({ input, ctx }) => {
      // チームメンバーかどうかチェック
      const isMember = await teamRepository.isMember(input.teamId, ctx.userId)

      if (!isMember && ctx.userRole !== 'admin') {
        throw new AuthorizationError('このチームの投稿を編集する権限がありません')
      }

      return await postRepository.update(input.postId, { ... })
    }),
})
```

## 認証フロー

### ログインフロー

```
[User Login]
  └→ Supabase Auth (supabase.auth.signInWithPassword)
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

## 重要な実装ルール

### ✅ 必須事項

1. **適切なprocedure選択**
   ```typescript
   // ✅ Good
   list: publicProcedure.query(...)       // 未認証OK
   create: userProcedure.mutation(...)    // 認証必須
   delete: adminProcedure.mutation(...)   // 管理者のみ

   // ❌ Bad
   delete: userProcedure.mutation(...)    // 一般ユーザーに削除権限
   ```

2. **認可エラーは`AuthorizationError`**
   ```typescript
   import { AuthorizationError } from '~/server/lib/errors'

   if (post.authorId !== ctx.userId) {
     throw new AuthorizationError('編集権限がありません')
   }
   ```

3. **contextから認証情報取得**
   ```typescript
   userProcedure.mutation(async ({ ctx }) => {
     const userId = ctx.userId      // 必ず存在
     const userRole = ctx.userRole  // 'user' または 'admin'
   })
   ```

4. **所有者チェックはRouter層で実施**
   ```typescript
   // ✅ Good: Router層でチェック
   if (post.authorId !== ctx.userId) {
     throw new AuthorizationError('権限がありません')
   }

   // ❌ Bad: Repository層でチェック（関心の分離）
   ```

### ⚠️ 注意事項

1. **管理者は全権限を持つ**
   ```typescript
   if (post.authorId !== ctx.userId && ctx.userRole !== 'admin') {
     throw new AuthorizationError('権限がありません')
   }
   ```

2. **publicProcedureではctx.userIdはundefined**
   ```typescript
   publicProcedure.query(async ({ ctx }) => {
     // ctx.userId: string | undefined
     // ctx.userRole: string | undefined
   })
   ```

3. **フロントエンドでのセッション更新**
   ```typescript
   router.refresh()  // ログイン/ログアウト後に必須
   ```

## 認可レベル一覧（auth.mdより）

### ロール定義

| ロール | 権限 |
|-------|------|
| admin | 全機能にアクセス可能 |
| user | 一般機能のみアクセス可能 |
| （未認証） | 公開APIのみアクセス可能 |

### 機能別の認可レベル例

| 機能 | Procedure | 権限要件 |
|-----|-----------|---------|
| 投稿一覧取得（公開済み） | publicProcedure | なし |
| 投稿作成 | userProcedure | 認証済み |
| 投稿更新（自分の） | userProcedure | 所有者 |
| 投稿削除（自分の） | userProcedure | 所有者 |
| ユーザー一覧取得 | adminProcedure | 管理者 |
| ユーザー削除 | adminProcedure | 管理者 |

## 参考実装ファイル

既存のコードパターンを参考にしてください：

- `server/middleware/index.ts` - 認証・認可ミドルウェア
- `server/router/post.ts` - procedure使用例
- `server/router/user.ts` - 管理者権限例
- `src/app/signin/_component/SigninForm.tsx` - ログインフォーム
- `docs/spec/auth.md` - 認可仕様

## トラブルシューティング

### Q1: procedureはどれを選ぶべき？

**A**: `docs/spec/auth.md`を参照。基本は：
- 認証不要 → `publicProcedure`
- 認証必須 → `userProcedure`
- 管理者のみ → `adminProcedure`

### Q2: 所有者チェックはどこで行う？

**A**: Router層で行う。認可エラーは`AuthorizationError`を使用。

```typescript
if (post.authorId !== ctx.userId) {
  throw new AuthorizationError('編集権限がありません')
}
```

### Q3: 管理者は全ての投稿を編集できるべき？

**A**: 仕様次第。一般的には管理者は全権限を持つ。

```typescript
if (post.authorId !== ctx.userId && ctx.userRole !== 'admin') {
  throw new AuthorizationError('権限がありません')
}
```

### Q4: フロントエンドでの権限チェックは？

**A**: UIの表示/非表示にのみ使用。セキュリティはバックエンドで担保。

```typescript
const { user } = useUser()

// UIの表示制御（セキュリティではない）
{user && <CreatePostButton />}
```

## 実装チェックリスト

実装完了後、以下を確認：

- [ ] 適切なprocedure選択（public/user/admin）
- [ ] contextから認証情報取得
- [ ] 認可エラーは`AuthorizationError`
- [ ] 所有者チェック実装（必要な場合）
- [ ] 管理者権限の考慮（必要な場合）
- [ ] フロントエンドでのセッション更新（ログイン/ログアウト後）
- [ ] publicProcedureではctx.userIdがundefinedを考慮
