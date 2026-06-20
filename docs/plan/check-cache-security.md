# Next.js キャッシュセキュリティチェック 設計書

## 概要

Next.js 15 App Router の Server Components とキャッシュ機能（ISR/SSG）を使用する際に発生し得るセキュリティリスクを検出するカスタムスキルの設計書。

## 背景

Next.js App Router では、Server Components のデフォルトキャッシュ動作により、認証状態に基づくデータが意図せず他のユーザーにキャッシュ・共有されるリスクがある。特に、`revalidate` 設定や `generateStaticParams` を使用した ISR/SSG ページで顕著。

## 検出対象の脆弱性パターン

### CACHE-001: 認証状態に基づく条件分岐のキャッシュ漏洩（極大リスク）

**概要**: ISR/SSG ページで認証状態によって異なるデータを取得し、それがキャッシュされることで他ユーザーに漏洩するリスク。

**検出パターン**:
- `revalidate` + `checkAuth()` または認証確認の組み合わせ
- `generateStaticParams` + 認証依存データ取得

**問題コード例**:
```typescript
// src/app/(public)/feed/[id]/page.tsx
export const revalidate = 360

export default async function Page({ params }: Props) {
  const { isAuthenticated } = await checkAuth()

  // 認証状態で分岐 - キャッシュされると危険
  if (isAuthenticated) {
    post = await api.post.user.find(postId) // 非公開記事も含む
  } else {
    post = await api.post.public.find(postId)
  }
}
```

**リスク**: 認証ユーザーがアクセスした際のレスポンス（非公開記事含む）がキャッシュされ、未認証ユーザーにも表示される。

### CACHE-002: 認証必須ページでの静的キャッシュ（大リスク）

**概要**: 認証が必要なページで `revalidate` または `generateStaticParams` が設定されている場合、ユーザー固有データがキャッシュされる可能性。

**検出パターン**:
- `(user)` または `(admin)` ルートグループ内での `revalidate` 設定
- `userProcedure` / `adminProcedure` API を呼び出すページでのキャッシュ設定

**問題コード例**:
```typescript
// src/app/(user)/posts/page.tsx - 暗黙的なキャッシュリスク
export default async function PostsPage({ searchParams }) {
  const api = await serverApi()
  const data = await api.post.user.myList({ ... }) // ユーザー固有データ
  return <PostsTable data={data} />
}
```

**リスク**: Server Component のデフォルトキャッシュ動作により、あるユーザーの投稿リストが他ユーザーにも表示される可能性。

### CACHE-003: 管理者データの静的キャッシュ（大リスク）

**概要**: 管理者向けページやデータが静的にキャッシュされ、権限のないユーザーに露出するリスク。

**検出パターン**:
- `/admin/` パス内での `revalidate` 設定
- `adminProcedure` API を呼び出すページでのキャッシュ設定

**問題コード例**:
```typescript
// src/app/admin/posts/page.tsx
export default async function AdminPostsPage({ searchParams }) {
  const api = await serverApi()
  const data = await api.post.admin.list({ ... }) // 管理者専用データ
  return <AdminPostsTable data={data} />
}
```

### CACHE-004: セッション依存データの generateMetadata キャッシュ（中リスク）

**概要**: `generateMetadata` 内で認証状態やユーザー情報に基づくメタデータを生成し、それがキャッシュされるリスク。

**検出パターン**:
- `generateMetadata` + 認証情報参照
- `generateMetadata` + ユーザー固有データ取得

### CACHE-005: 動的データの過度なキャッシュ時間（小リスク）

**概要**: 頻繁に更新されるべきデータに長いキャッシュ時間が設定されている場合の情報鮮度問題。

**検出パターン**:
- `revalidate > 3600` (1時間以上)
- 投稿、コメント等の UGC に対する長時間キャッシュ

## チェック対象ファイルパターン

```
src/app/**/page.tsx
src/app/**/layout.tsx
```

## レポート出力形式

`docs/review/cache-security.md` に以下の形式で出力:

```markdown
# Next.js キャッシュセキュリティレポート

生成日時: YYYY-MM-DD

## エグゼクティブサマリー
[検出された問題の概要]

## 検出結果

### 極大（Critical）
[CACHE-001 該当箇所]

### 大（High）
[CACHE-002, CACHE-003 該当箇所]

### 中（Medium）
[CACHE-004 該当箇所]

### 小（Low）
[CACHE-005 該当箇所]

## 推奨対応
[各問題の修正方法]

## チェック済みファイル
[チェックしたファイル一覧]
```

## 修正ガイドライン

### 認証依存ページのキャッシュ無効化

```typescript
// 動的レンダリングを強制
export const dynamic = 'force-dynamic'

// または revalidate = 0
export const revalidate = 0
```

### 認証状態の分離

```typescript
// Public なデータのみキャッシュ対象
export const revalidate = 360

export default async function Page({ params }: Props) {
  // 公開データのみ取得（認証分岐なし）
  const post = await api.post.public.find(postId)

  return (
    <>
      <PublicContent post={post} />
      {/* 認証依存部分はクライアントコンポーネントで */}
      <AuthenticatedActions postId={postId} />
    </>
  )
}
```

### ユーザー固有ページの適切な設定

```typescript
// src/app/(user)/posts/page.tsx
export const dynamic = 'force-dynamic' // キャッシュ無効化

export default async function PostsPage({ searchParams }) {
  // ...
}
```

## 関連ドキュメント

- Next.js Caching: https://nextjs.org/docs/app/building-your-application/caching
- Data Fetching Patterns: https://nextjs.org/docs/app/building-your-application/data-fetching/patterns
- Security Best Practices: https://nextjs.org/docs/app/building-your-application/data-fetching/security

## 既知の問題箇所（初期調査）

| ファイル | ルール | リスク | 問題点 |
|---------|--------|--------|--------|
| `src/app/(public)/feed/[id]/page.tsx` | CACHE-001 | 極大 | `revalidate=360` + 認証分岐によるデータ取得 |
| `src/app/(user)/posts/page.tsx` | CACHE-002 | 大 | 暗黙的キャッシュ + `userProcedure` API |
| `src/app/admin/posts/page.tsx` | CACHE-003 | 大 | 暗黙的キャッシュ + `adminProcedure` API |
