# tRPC 実装ガイド

このドキュメントでは、プロジェクトにおける tRPC の設定方法と実装パターンについて説明します。

**最終更新日**: 2025-12-12

## 目次

- [tRPC の基本設定](#trpcの基本設定)
- [tRPC の用途別クライアント](#trpcの用途別クライアント)
- [ローディング状態の管理](#ローディング状態の管理)
- [実装例](#実装例)
- [最適化テクニック](#最適化テクニック)

## tRPC の基本設定

### 1. API 設定

`/server/router.ts` にルーターとリクエスト/レスポンスの型を設定します。

### 2. クライアント設定

`/lib/trpc` にてクライアント設定を行います。

### 開発パネル

tRPC のメソッド一覧と動作確認は以下の開発パネルで確認できます：

- http://localhost:3000/api/trpc/panel

## tRPC の用途別クライアント

プロジェクトでは、以下の3つのクライアントを用途に応じて使い分けます。

### clientApi

**用途**: クライアントコンポーネントから API を呼び出す場合

```tsx
import { clientApi } from '@/lib/trpc/client-api'

// 使用例
const { data, isLoading } = clientApi.post.list.useQuery()
```

### nativeApi

**用途**: Native アプリから API を呼び出す場合

```tsx
import { nativeApi } from '@/lib/trpc/native-api'

// 使用例
const { data, isLoading } = nativeApi.post.list.useQuery()
```

### serverApi

**用途**: サーバーコンポーネントから API を呼び出す場合

```tsx
import { serverApi } from '@/lib/trpc/server-api'

// 使用例
const posts = await serverApi.post.list()
```

**重要**: 認証が必要なメソッドは `getIsLoggedIn` を使って認証を確認しないとページごとレンダリングエラーになります。

## ローディング状態の管理

tRPC のクエリやミューテーションは、`useState` で独自のローディング状態を管理する必要がありません。tRPC が提供する状態を直接使用できます。

### useQuery のローディング状態

```tsx
// ❌ 非推奨: useStateで独自に管理
const [isLoading, setIsLoading] = useState(false)
const { data } = clientApi.post.list.useQuery()

// ✅ 推奨: tRPCの状態を直接使用
const { data, isLoading, isFetching, isError, error } = clientApi.post.list.useQuery()

// 使用例
if (isLoading) return <LoadingSpinner />
if (isError) return <ErrorMessage error={error} />
```

#### useQuery で利用可能な状態

- `isLoading`: 初回ロード中（データがまだない状態）
- `isFetching`: データ取得中（リフェッチ含む）
- `isSuccess`: データ取得成功
- `isError`: エラー発生
- `isPending`: クエリが保留中
- `status`: `'pending'` | `'error'` | `'success'`
- `fetchStatus`: `'fetching'` | `'paused'` | `'idle'`

### useMutation のローディング状態

```tsx
// ❌ 非推奨: useStateで独自に管理
const [isLoading, setIsLoading] = useState(false)
const createPost = clientApi.post.create.useMutation({
  onMutate: () => setIsLoading(true),
  onSettled: () => setIsLoading(false)
})

// ✅ 推奨: tRPCの状態を直接使用
const createPost = clientApi.post.create.useMutation()

// 使用例
const handleSubmit = () => {
  // createPost.isPending で状態をチェック
  if (createPost.isPending) return // 二重送信防止

  createPost.mutate(data)
}

// UIでの使用
<Button loading={createPost.isPending}>
  送信
</Button>
```

#### useMutation で利用可能な状態

- `isPending`: ミューテーション実行中（旧 `isLoading`）
- `isSuccess`: ミューテーション成功
- `isError`: エラー発生
- `isIdle`: 初期状態（まだ実行されていない）
- `status`: `'idle'` | `'pending'` | `'error'` | `'success'`
- `data`: 成功時のレスポンスデータ
- `error`: エラー時のエラーオブジェクト
- `variables`: 最後に渡された引数
- `reset`: 状態をリセット

## 実装例

### クエリの実装例

```tsx
export function PostsList() {
  const { data: posts, isLoading, isError, error, refetch } =
    clientApi.post.list.useQuery({
      limit: 10,
      offset: 0
    })

  if (isLoading) {
    return <Skeleton height={200} />
  }

  if (isError) {
    return (
      <Alert color="red">
        エラーが発生しました: {error.message}
        <Button onClick={() => refetch()}>再試行</Button>
      </Alert>
    )
  }

  return (
    <div>
      {posts?.map(post => (
        <PostCard key={post.id} post={post} />
      ))}
    </div>
  )
}
```

### ミューテーションの実装例（完全版）

```tsx
export function CreatePostForm() {
  const createPost = clientApi.post.create.useMutation({
    onSuccess: (data) => {
      // dataには作成された投稿データが入っている
      notifications.show({
        title: '成功',
        message: `投稿「${data.title}」を作成しました`
      })
    },
    onError: (error) => {
      notifications.show({
        title: 'エラー',
        message: error.message,
        color: 'red'
      })
    }
  })

  const handleSubmit = async (data: PostCreateInput) => {
    // isPendingをチェックして二重送信を防ぐ
    if (createPost.isPending) return

    createPost.mutate(data) // mutateAsyncではなくmutateを使用
  }

  return (
    <form onSubmit={handleSubmit}>
      {/* フォームフィールド */}

      <Button
        type="submit"
        loading={createPost.isPending}
        disabled={createPost.isPending}
      >
        {createPost.isPending ? '送信中...' : '投稿する'}
      </Button>

      {/* エラー表示 */}
      {createPost.isError && (
        <Alert color="red" mt="md">
          {createPost.error?.message}
        </Alert>
      )}

      {/* 成功メッセージ */}
      {createPost.isSuccess && (
        <Alert color="green" mt="md">
          投稿を作成しました！
        </Alert>
      )}
    </form>
  )
}
```

### 複数の状態を活用する例

```tsx
export function DeletePostButton({ postId }: { postId: string }) {
  const deletePost = clientApi.post.delete.useMutation()

  // 各状態を使った条件分岐
  if (deletePost.isIdle) {
    // まだ何もしていない状態
    return (
      <Button
        color="red"
        onClick={() => deletePost.mutate({ id: postId })}
      >
        削除
      </Button>
    )
  }

  if (deletePost.isPending) {
    // 削除処理中
    return <Button loading color="red">削除中...</Button>
  }

  if (deletePost.isSuccess) {
    // 削除成功
    return <Text color="green">削除しました</Text>
  }

  if (deletePost.isError) {
    // エラー発生
    return (
      <>
        <Text color="red">{deletePost.error.message}</Text>
        <Button
          color="red"
          onClick={() => deletePost.reset()} // リセットして再試行可能に
        >
          再試行
        </Button>
      </>
    )
  }
}
```

### 複数のクエリを組み合わせる例

```tsx
export function Dashboard() {
  const postsQuery = clientApi.post.list.useQuery()
  const usersQuery = clientApi.user.list.useQuery()
  const tagsQuery = clientApi.tag.list.useQuery()

  // すべてのクエリがロード中
  const isLoading = postsQuery.isLoading || usersQuery.isLoading || tagsQuery.isLoading

  // いずれかでエラー
  const hasError = postsQuery.isError || usersQuery.isError || tagsQuery.isError

  if (isLoading) {
    return <LoadingOverlay />
  }

  if (hasError) {
    return <ErrorBoundary />
  }

  return (
    <div>
      {/* データを表示 */}
    </div>
  )
}
```

## 最適化テクニック

### optimistic Update（楽観的更新）

```tsx
const utils = clientApi.useUtils()
const updatePost = clientApi.post.update.useMutation({
  // 楽観的更新
  onMutate: async (newData) => {
    // 既存のクエリをキャンセル
    await utils.post.get.cancel({ id: newData.id })

    // 現在のデータを保存
    const previousPost = utils.post.get.getData({ id: newData.id })

    // 楽観的に更新
    utils.post.get.setData({ id: newData.id }, (old) => ({
      ...old,
      ...newData
    }))

    return { previousPost }
  },
  // エラー時はロールバック
  onError: (err, newData, context) => {
    if (context?.previousPost) {
      utils.post.get.setData(
        { id: newData.id },
        context.previousPost
      )
    }
  },
  // 成功・失敗に関わらず再フェッチ
  onSettled: (data, error, variables) => {
    utils.post.get.invalidate({ id: variables.id })
  }
})
```

### リファクタリング例

#### Before (useState 使用)

```tsx
const [isLoading, setIsLoading] = useState(false)
const [error, setError] = useState<string | null>(null)

const handleDelete = async () => {
  setIsLoading(true)
  setError(null)

  try {
    await deletePost.mutateAsync({ id })
    notifications.show({ message: '削除しました' })
  } catch (err) {
    setError(err.message)
    notifications.show({ message: 'エラーが発生しました', color: 'red' })
  } finally {
    setIsLoading(false)
  }
}
```

#### After (tRPC の状態使用)

```tsx
const deletePost = clientApi.post.delete.useMutation({
  onSuccess: () => {
    notifications.show({ message: '削除しました' })
  },
  onError: (error) => {
    notifications.show({
      message: error.message || 'エラーが発生しました',
      color: 'red'
    })
  }
})

const handleDelete = () => {
  if (deletePost.isPending) return
  deletePost.mutate({ id })
}

// UIでの使用
<Button
  onClick={handleDelete}
  loading={deletePost.isPending}
  color="red"
>
  削除
</Button>
```

## まとめ

- tRPC のクエリ/ミューテーションは豊富な状態を提供
- `useState` での独自管理は不要
- `isPending`、`isLoading`、`isError` などを直接使用
- コードがシンプルになり、バグが減る
- TypeScript の型サポートも完璧

## 関連ドキュメント

- [アーキテクチャ](./architecture.md) - プロジェクトの構造
- [技術スタック](./tech-stack.md) - 使用している技術
- [認証ガイド](./auth-guide.md) - 認証・認可の実装
