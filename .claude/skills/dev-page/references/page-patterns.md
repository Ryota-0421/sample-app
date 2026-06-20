# ページ実装パターン リファレンス

## Phase 2: ダミーデータでのUI実装パターン

### 一覧画面

```tsx
'use client'

// TODO: Phase 3でclientApi.xxx.list.useQuery()に差し替え
const DUMMY_POSTS = [
  { id: '1', title: 'サンプル記事1', createdAt: '2025-01-01' },
  { id: '2', title: 'サンプル記事2', createdAt: '2025-01-02' },
]

export const PostList = () => {
  const posts = DUMMY_POSTS
  const isLoading = false

  if (isLoading) return <LoadingOverlay visible />
  if (posts.length === 0) return <Text>データがありません</Text>

  return (
    <div>
      {posts.map((post) => (
        <PostItem key={post.id} post={post} />
      ))}
    </div>
  )
}
```

### 詳細画面

```tsx
// TODO: Phase 3でclientApi.xxx.find.useQuery({ id })に差し替え
const DUMMY_POST = {
  id: '1', title: 'サンプル記事', content: 'サンプル本文',
  createdAt: '2025-01-01', author: { name: 'テストユーザー' },
}
```

### フォーム

```tsx
const onSubmit = async (values: PostCreateValues) => {
  // TODO: Phase 3でcreateMutation.mutateAsync(values)に差し替え
  console.log('送信データ:', values)
  notifications.show({ message: '（ダミー）作成しました' })
}
```

---

## Phase 3: APIつなぎ込みパターン

### useQuery（データ取得）

**一覧画面の差し替え:**

```tsx
'use client'

import { clientApi } from '~/lib/trpc/client-api'

export const PostList = () => {
  // ダミーデータ → 実API
  const { data: posts, isLoading } = clientApi.post.list.useQuery()

  if (isLoading) return <LoadingOverlay visible />
  if (!posts || posts.length === 0) return <Text>データがありません</Text>

  return (
    <div>
      {posts.map((post) => (
        <PostItem key={post.id} post={post} />
      ))}
    </div>
  )
}
```

**詳細画面の差し替え:**

```tsx
export const PostDetail = ({ id }: { id: string }) => {
  const { data: post, isLoading } = clientApi.post.find.useQuery({ id })

  if (isLoading) return <LoadingOverlay visible />
  if (!post) return <Text>見つかりません</Text>

  return <div>{post.title}</div>
}
```

### useMutation（データ送信）

```tsx
export const CreatePostForm = () => {
  const createMutation = clientApi.post.create.useMutation()
  const [isLoading, setIsLoading] = useState(false)

  const onSubmit = async (values: PostCreateValues) => {
    setIsLoading(true)
    try {
      await createMutation.mutateAsync(values)
      notifications.show({ message: '作成しました' })
    } catch (error) {
      notifications.show({ message: 'エラーが発生しました', color: 'red' })
    } finally {
      setIsLoading(false)
    }
  }

  // ...
}
```

### リフェッチ戦略

```tsx
// パターン1: refetchを渡す
const { data, refetch } = clientApi.post.list.useQuery()
// → 子コンポーネントにonUpdate={refetch}を渡す

// パターン2: utils.invalidateでキャッシュ無効化
const utils = clientApi.useUtils()
await createMutation.mutateAsync(values)
await utils.post.list.invalidate()
```

### 状態ハンドリング一覧

| 状態 | 実装内容 |
|------|----------|
| ローディング | `isLoading` で `LoadingOverlay` 表示 |
| 空データ | データ0件時のメッセージ表示 |
| エラー | `onError` またはtry-catchでトースト通知 |
| 成功 | `notifications.show` で成功通知 |
| リフェッチ | mutation成功後の `refetch` またはクエリ無効化 |
