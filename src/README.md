# フロントエンド開発ガイド

このドキュメントは、Next.js 15（App Router）、Mantine UI、tRPCを使用したフロントエンド開発のガイドです。

## アーキテクチャ概要

### 技術スタック
- **Framework**: Next.js 15 with App Router
- **UIライブラリ**: Mantine v7
- **API通信**: tRPC v11
- **フォーム管理**: React Hook Form + Zod
- **認証**: Supabase Auth
- **スタイリング**: Mantine Core + CSS Modules

### ディレクトリ構造
```
src/
├── app/                    # Next.js App Router
│   ├── [page]/            # 各ページディレクトリ
│   │   ├── page.tsx       # ページコンポーネント
│   ├── layout.tsx         # ルートレイアウト
│   └── globals.css        # グローバルスタイル
├── components/            # 共有コンポーネント
├── lib/                   # ライブラリ設定
│   └── trpc/             
│       ├── client-api.ts  # クライアントAPI
│       └── server-api.ts  # サーバーAPI
├── serverActions/         # Server Actions
└── const/                 # 定数定義
```

## 開発パターン

### Server Component vs Client Component

#### Server Component（デフォルト）
```typescript
// src/app/users/page.tsx
import { serverApi } from '~/lib/trpc/server-api'

export default async function Page() {
  const users = await serverApi().user.list()
  
  return (
    <div>
      {users.map(user => (
        <div key={user.id}>{user.name}</div>
      ))}
    </div>
  )
}
```

#### Client Component
```typescript
// src/app/users/Users.tsx
'use client'

import { clientApi } from '~/lib/trpc/client-api'

export const Users = () => {
  const { data: users } = clientApi.user.list.useQuery()

  return (
    <div>
      {users?.map(user => (
        <div key={user.id}>{user.name}</div>
      ))}
    </div>
  )
}
```

## 一覧ページの作り方

### 基本構造

#### 1. ページファイル（Server Component）
```typescript
// src/app/posts/page.tsx
import { Flex } from '@mantine/core'
import { PostList } from './PostList'

export default async function PostsPage() {
  return (
    <Flex
      direction="column"
      justify="space-between"
      align="center"
      p="6rem"
      mih="100vh"
    >
      <PostList />
    </Flex>
  )
}
```

#### 2. 一覧コンポーネント（Client Component）
```typescript
// src/app/posts/PostList.tsx
'use client'

import { useState } from 'react'
import { clientApi } from '~/lib/trpc/client-api'
import { Card, Title, Text, Stack, Button } from '@mantine/core'

export const PostList = () => {
  const { data: posts, refetch } = clientApi.post.list.useQuery()
  const [editingId, setEditingId] = useState<number | null>(null)

  return (
    <Stack gap="md">
      <Title order={1}>記事一覧</Title>

      {posts?.map((post) => (
        <Card key={post.id} withBorder shadow="sm">
          <Text>{post.title}</Text>
          <Text>{post.content}</Text>

          <Button onClick={() => setEditingId(post.id)}>
            編集
          </Button>
        </Card>
      ))}
    </Stack>
  )
}
```

### テーブル形式の一覧

```typescript
// src/app/users/Users.tsx
'use client'

import { Table, Container, ScrollArea } from '@mantine/core'
import { clientApi } from '~/lib/trpc/client-api'

export const Users = () => {
  const { data: users, refetch } = clientApi.user.list.useQuery()

  return (
    <Container size="md">
      <ScrollArea>
        <Table withColumnBorders highlightOnHover striped>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>名前</Table.Th>
              <Table.Th>メールアドレス</Table.Th>
              <Table.Th>操作</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {users?.map((user) => (
              <Table.Tr key={user.id}>
                <Table.Td>{user.name}</Table.Td>
                <Table.Td>{user.email}</Table.Td>
                <Table.Td>
                  <Button>編集</Button>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </ScrollArea>
    </Container>
  )
}
```

### パフォーマンス最適化

#### Server Component でのデータ取得
```typescript
// src/app/posts/page.tsx
import { serverApi } from '~/lib/trpc/server-api'

export const dynamic = 'force-dynamic' // 動的レンダリング

export default async function PostsPage() {
  // サーバーサイドでデータ取得
  const posts = await serverApi().post.list()
  
  return <PostList initialData={posts} />
}
```

## 詳細ページの作り方

### 動的ルーティング

#### 1. ディレクトリ構造
```
src/app/posts/
├── page.tsx              # 一覧ページ
└── [id]/                 # 動的ルート
    └── page.tsx          # 詳細ページ
```

#### 2. 詳細ページの実装
```typescript
// src/app/posts/[id]/page.tsx
import { notFound } from 'next/navigation'
import { serverApi } from '~/lib/trpc/server-api'
import { PostDetail } from './PostDetail'

type Props = {
  params: { id: string }
}

export default async function PostDetailPage({ params }: Props) {
  const postId = Number(params.id)
  if (isNaN(postId)) notFound()
  const post = await serverApi().post.find(postId)
  if (!post) notFound()
  return <PostDetail post={post} />
}
```

#### 3. 詳細コンポーネント
```tsx
// src/app/posts/[id]/PostDetail.tsx
'use client'

import { Card, Title, Text, Button, Group } from '@mantine/core'
import { useRouter } from 'next/navigation'
import type { PostFindOutput } from '~/server/router/post'

type Props = {
  post: PostFindOutput
}

export const PostDetail = ({ post }: Props) => {
  const router = useRouter()

  return (
    <Card withBorder shadow="sm" p="xl">
      <Title order={1} mb="md">{post.title}</Title>
      <Text mb="xl">{post.content}</Text>

      <Group>
        <Button onClick={() => router.push('/posts')}>
          一覧に戻る
        </Button>
        <Button variant="outline">
          編集
        </Button>
      </Group>
    </Card>
  )
}
```

## フォームの作り方

### 基本的なフォーム実装

#### 1. Zodスキーマの定義
```tsx
// schema/post.ts
import { z } from 'zod'

export const postCreateSchema = z.object({
  title: z.string().min(1, 'タイトルは必須です'),
  content: z.string().min(1, '内容は必須です')
})

export type PostCreateSchema = z.infer<typeof postCreateSchema>
```

#### 2. 作成フォームコンポーネント
```tsx
// src/app/posts/CreatePostForm.tsx
'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { clientApi } from '~/lib/trpc/client-api'
import { postCreateSchema, type PostCreateSchema } from '~/schema/post'
import { Button, TextInput, Stack, Fieldset } from '@mantine/core'

type Props = {
  onSuccess?: () => void
}

export const CreatePostForm = ({ onSuccess }: Props) => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<PostCreateSchema>({
    resolver: zodResolver(postCreateSchema)
  })
  
  const createPost = clientApi.post.create.useMutation({
    onSuccess: () => {
      reset()
      onSuccess?.()
    }
  })
  
  const onSubmit = async (data: PostCreateSchema) => {
    await createPost.mutateAsync(data)
  }
  
  return (
    <Fieldset>
      <Stack gap="1rem">
        <TextInput
          label="タイトル"
          placeholder="タイトルを入力"
          {...register('title')}
          error={errors.title?.message}
          disabled={isSubmitting || createPost.isPending}
        />
        
        <TextInput
          label="内容"
          placeholder="投稿内容を入力"
          {...register('content')}
          error={errors.content?.message}
          disabled={isSubmitting || createPost.isPending}
        />
        
        <Button 
          onClick={handleSubmit(onSubmit)} 
          loading={isSubmitting || createPost.isPending}
        >
          作成
        </Button>
      </Stack>
    </Fieldset>
  )
}
```

### 更新フォームコンポーネント

```typescript
// src/app/posts/UpdatePostForm.tsx
'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { clientApi } from '~/lib/trpc/client-api'
import { postUpdateSchema, type PostUpdateSchema } from '~/schema/post'
import { Button, TextInput, Stack, Group } from '@mantine/core'
import type { PostFindOutput } from '~/server/router/post'

type Props = {
  post: PostFindOutput
  onSuccess?: () => void
  onCancel?: () => void
}

export const UpdatePostForm = ({ post, onSuccess, onCancel }: Props) => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<PostUpdateSchema>({
    resolver: zodResolver(postUpdateSchema),
    defaultValues: {
      id: post.id,
      title: post.title,
      content: post.content
    }
  })
  
  const updatePost = clientApi.post.update.useMutation({
    onSuccess: () => {
      onSuccess?.()
    }
  })
  
  const onSubmit = async (data: PostUpdateSchema) => {
    await updatePost.mutateAsync(data)
  }
  
  return (
    <Stack gap="1rem">
      <TextInput
        label="タイトル"
        {...register('title')}
        error={errors.title?.message}
        disabled={isSubmitting || updatePost.isPending}
      />
      
      <TextInput
        label="内容"
        {...register('content')}
        error={errors.content?.message}
        disabled={isSubmitting || updatePost.isPending}
      />
      
      <Group>
        <Button 
          onClick={handleSubmit(onSubmit)} 
          loading={isSubmitting || updatePost.isPending}
        >
          更新
        </Button>
        
        <Button 
          variant="outline" 
          onClick={onCancel}
          disabled={isSubmitting || updatePost.isPending}
        >
          キャンセル
        </Button>
      </Group>
    </Stack>
  )
}
```

### 削除ボタンコンポーネント

```typescript
// src/app/posts/DeletePostButton.tsx
'use client'

import { Button } from '@mantine/core'
import { modals } from '@mantine/modals'
import { clientApi } from '~/lib/trpc/client-api'

type Props = {
  postId: number
  onSuccess?: () => void
}

export const DeletePostButton = ({ postId, onSuccess }: Props) => {
  const deletePost = clientApi.post.delete.useMutation({
    onSuccess: () => {
      onSuccess?.()
    }
  })
  
  const handleDelete = () => {
    modals.openConfirmModal({
      title: '削除確認',
      children: 'この投稿を削除してもよろしいですか？',
      labels: { confirm: '削除', cancel: 'キャンセル' },
      confirmProps: { color: 'red' },
      onConfirm: async () => {
        await deletePost.mutateAsync(postId)
      }
    })
  }
  
  return (
    <Button 
      color="red" 
      onClick={handleDelete}
      loading={deletePost.isPending}
    >
      削除
    </Button>
  )
}
```

## 認証が必要なページ

### 認証関数の使い方

#### `checkAuth()` - 通常の認証チェック（高速）
ページ表示やナビゲーション制御で使用。getSession()でCookieから直接取得。

```typescript
import { checkAuth } from '@/serverActions/supabaseAuth'

export default async function Page() {
  const { isAuthenticated, isAdmin, user } = await checkAuth()
  
  if (!isAuthenticated) {
    redirect('/signin')
  }
  
  return <div>Welcome {user?.email}</div>
}
```

#### `requireAuth()` - セキュアな認証チェック  
データ更新・削除など重要な操作で使用。必ずAPIで検証。

```typescript
import { requireAuth } from '@/serverActions/supabaseAuth'

export default async function DeleteAccountPage() {
  const { isAuthenticated, user } = await requireAuth()
  
  if (!isAuthenticated) {
    redirect('/signin')
  }
  
  // 重要な処理...
}
```

### LayoutとPageでのデータ共有

各コンポーネントで`checkAuth()`を呼んでOK。React.cache()により同一リクエスト内では自動的にキャッシュされます。

```typescript
// layout.tsx
export default async function Layout({ children }) {
  const { isAuthenticated } = await checkAuth() // 初回実行
  if (!isAuthenticated) redirect('/signin')
  return <div>{children}</div>
}

// page.tsx  
export default async function Page() {
  const { user } = await checkAuth() // キャッシュから取得（0ms）
  return <div>{user?.email}</div>
}
```

### 使い分けの目安

| 用途 | 使用する関数 | 理由 |
|------|-------------|------|
| ページ表示 | `checkAuth()` | 高速 |
| ナビゲーション制御 | `checkAuth()` | 高速 |
| データ読み取り | `checkAuth()` | 高速 |
| データ更新・削除 | `requireAuth()` | セキュア |
| 決済処理 | `requireAuth()` | セキュア |
| 管理者機能 | `requireAuth()` | セキュア |

## ベストプラクティス

### 1. コンポーネント設計
- **単一責任の原則**: 各コンポーネントは1つの責務のみ
- **Props型の明示**: TypeScriptで型を定義
- **エラーハンドリング**: tRPCのonErrorで適切に処理

### 2. 状態管理
- **ローカル状態**: useStateで管理
- **サーバー状態**: tRPCのuseQueryで管理
- **フォーム状態**: React Hook Formで管理

### 3. パフォーマンス
- **Server Component優先**: 可能な限りServer Componentを使用
- **動的インポート**: 必要に応じてコンポーネントを遅延ロード
- **メモ化**: useMemo/useCallbackで最適化

### 4. アクセシビリティ
- **セマンティックHTML**: 適切なHTML要素を使用
- **ARIA属性**: 必要に応じて追加
- **キーボード操作**: Tab順序とフォーカス管理

### 5. エラー処理
グローバルエラーハンドリングを利用する。

## デバッグツール

### tRPC Panel
開発環境で `http://localhost:3000/api/trpc/panel` にアクセスすると、APIエクスプローラーが利用できます。

### React Developer Tools
ブラウザ拡張機能でコンポーネントツリーと状態を確認できます。

### Next.js Dev Tools
`npm run dev`で起動時に、エラーオーバーレイとファストリフレッシュが有効になります。