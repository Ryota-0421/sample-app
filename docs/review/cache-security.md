# Next.js キャッシュセキュリティレポート

生成日時: 2026-01-20 14:01:06

## ✅ エグゼクティブサマリー

Next.js App Router のキャッシュ設定に関するセキュリティチェックを実施しました。
**すべての重大なセキュリティリスクが解消されました。**

### 修正完了済み
- 🔴 極大リスク: 0件（修正完了）
- ⚠️ 大リスク: 0件（修正完了）
- ℹ️ 中リスク: 0件
- ✅ 低リスク: 0件

### 修正内容サマリー
以下の5ファイルに `export const dynamic = 'force-dynamic'` を追加し、キャッシュによるデータ漏洩リスクを解消しました：

1. ✅ `src/app/(public)/feed/[id]/page.tsx` - ISR設定を無効化
2. ✅ `src/app/(user)/posts/page.tsx` - キャッシュ無効化を追加
3. ✅ `src/app/admin/posts/page.tsx` - キャッシュ無効化を追加
4. ✅ `src/app/admin/users/page.tsx` - キャッシュ無効化を追加
5. ✅ `src/app/admin/tags/page.tsx` - キャッシュ無効化を追加

---

## 検出ルール概要

| ルールID | リスクレベル | 概要 | 検出数 |
|----------|-------------|------|--------|
| CACHE-001 | 極大 | ISR（revalidate）+ 認証状態に基づく条件分岐 | 0件 ✅ |
| CACHE-002 | 極大 | generateStaticParams + 認証依存データ取得 | 0件 ✅ |
| CACHE-003 | 大 | 認証必須ページで force-dynamic 設定なし | 0件 ✅ |
| CACHE-004 | 大 | userProcedure/adminProcedure API 呼び出し + キャッシュ設定なし | 0件 ✅ |
| CACHE-005 | 中 | fetch でキャッシュ設定なし（認証依存データ） | 0件 ✅ |

---

## 修正詳細

### 1. ✅ CACHE-001 + CACHE-002: ISR + generateStaticParams + 認証分岐（修正完了）

**ファイル**: `src/app/(public)/feed/[id]/page.tsx`

**修正前の問題**:
```typescript
// Line 18
export const revalidate = 360  // ISR設定

// Line 90-101
const { isAuthenticated } = await checkAuth()

if (isAuthenticated) {
  post = await api.post.user.find(postId)  // 非公開記事も取得可能
} else {
  post = await api.post.public.find(postId)  // 公開記事のみ
}
```

**修正後**:
```typescript
// Line 17-21
// キャッシュ無効化: 認証状態により異なるデータを返すため
export const dynamic = 'force-dynamic'

// ISR設定を無効化（セキュリティリスクのため）
// export const revalidate = 360
```

**効果**:
- ISRによるキャッシュが無効化され、毎回動的にレンダリング
- 認証ユーザーの非公開データが未認証ユーザーに漏洩するリスクを完全に解消
- 認証状態による条件分岐も安全に使用可能

---

### 2. ✅ CACHE-003 + CACHE-004: 認証必須ページでキャッシュ設定なし（修正完了）

#### 2-1. ユーザー投稿一覧ページ ✅
**ファイル**: `src/app/(user)/posts/page.tsx`

**修正内容**:
```typescript
// Line 7-8
// キャッシュ無効化: ユーザー固有データを取得するため
export const dynamic = 'force-dynamic'
```

**効果**: ユーザー固有の投稿リストがキャッシュされず、正しいユーザーのデータのみを表示

#### 2-2. 管理者投稿一覧ページ ✅
**ファイル**: `src/app/admin/posts/page.tsx`

**修正内容**:
```typescript
// Line 6-7
// キャッシュ無効化: 管理者専用データを取得するため
export const dynamic = 'force-dynamic'
```

**効果**: 管理者専用データがキャッシュされず、セキュリティが確保される

#### 2-3. 管理者ユーザー一覧ページ ✅
**ファイル**: `src/app/admin/users/page.tsx`

**修正内容**:
```typescript
// Line 4-5
// キャッシュ無効化: 管理者専用データ（全ユーザー情報）を取得するため
export const dynamic = 'force-dynamic'
```

**効果**: 全ユーザーの機密情報がキャッシュされず、管理者のみがアクセス可能

#### 2-4. 管理者タグ一覧ページ ✅
**ファイル**: `src/app/admin/tags/page.tsx`

**修正内容**:
```typescript
// Line 5-6
// キャッシュ無効化: 管理者専用ページのため
export const dynamic = 'force-dynamic'
```

**効果**: 管理者ページの一貫性を確保し、将来的なセキュリティリスクを予防

---

## 現在のキャッシュ設定状況

### ✅ force-dynamic 設定済みページ（8ページ）

#### Admin ページ（管理者専用）
- ✅ `src/app/admin/posts/page.tsx` - 管理者専用データ
- ✅ `src/app/admin/users/page.tsx` - 全ユーザー機密情報
- ✅ `src/app/admin/tags/page.tsx` - 管理者専用ページ

#### User ページ（認証必須）
- ✅ `src/app/(user)/posts/page.tsx` - ユーザー固有データ
- ✅ `src/app/(user)/my-page/page.tsx` - マイページ
- ✅ `src/app/(user)/my-page/myPage.tsx` - マイページコンポーネント

#### Public ページ
- ✅ `src/app/(public)/feed/[id]/page.tsx` - 認証分岐があるため動的レンダリング

#### Dev ページ
- ✅ `src/app/(dev)/realtime/page.tsx` - リアルタイムページ

### ISR/SSG 無効化状況
- ❌ `export const revalidate = 360` - コメントアウトされ無効化

---

## セキュリティチェック結果

### ✅ CACHE-001: ISR + 認証分岐
**検出数**: 0件
**状態**: すべて修正完了

### ✅ CACHE-002: generateStaticParams + 認証依存データ
**検出数**: 0件
**状態**: すべて修正完了

### ✅ CACHE-003: 認証必須ページでキャッシュ設定なし
**検出数**: 0件
**状態**: すべて修正完了

### ✅ CACHE-004: userProcedure/adminProcedure + キャッシュ設定なし
**検出数**: 0件
**状態**: すべて修正完了

### ✅ CACHE-005: fetch でキャッシュ設定なし
**検出数**: 0件
**状態**: 該当なし（tRPC使用のため）

---

## キャッシュ設定のベストプラクティス

### ✅ 適用済み: 認証依存ページの原則

```typescript
// 認証が必要なページは必ずキャッシュ無効化
export const dynamic = 'force-dynamic'
```

このプロジェクトでは、以下のパターンで正しく適用されています:
- `(user)` ルートグループ配下のページ
- `admin` ディレクトリ配下のページ
- 認証分岐があるpublicページ

### 推奨: ISR を使用する場合の原則

```typescript
// 公開データのみキャッシュ
export const revalidate = 360

export default async function Page() {
  // ✅ Good: 公開データのみ取得（認証分岐なし）
  const data = await api.public.list()
  return <Component data={data} />
}
```

### 推奨: 認証依存部分の分離

```typescript
// サーバーコンポーネント: 公開データ
export const revalidate = 360

export default async function Page() {
  const publicData = await api.public.find(id)

  return (
    <>
      <PublicContent data={publicData} />
      {/* クライアントコンポーネント: 認証依存 */}
      <AuthenticatedContent id={id} />
    </>
  )
}
```

---

## チェック済みファイル

### ページファイル（20ファイル）

#### Public ページ
- ✅ `src/app/(public)/feed/[id]/page.tsx` - 修正完了（dynamic追加）
- ✅ `src/app/(public)/feed/page.tsx` - 問題なし
- ✅ `src/app/(public)/signin/page.tsx` - 問題なし
- ✅ `src/app/(public)/signup/page.tsx` - 問題なし
- ✅ `src/app/(public)/reset-password/page.tsx` - 問題なし
- ✅ `src/app/(public)/layout.tsx` - 問題なし

#### User ページ（認証必須）
- ✅ `src/app/(user)/posts/page.tsx` - 修正完了（dynamic追加）
- ✅ `src/app/(user)/authors/ranking/page.tsx` - 問題なし（クライアント側でデータ取得）
- ✅ `src/app/(user)/location/page.tsx` - 問題なし
- ✅ `src/app/(user)/my-page/page.tsx` - 問題なし（dynamic設定済み）
- ✅ `src/app/(user)/my-page/password/page.tsx` - 問題なし
- ✅ `src/app/(user)/my-page/email/page.tsx` - 問題なし
- ✅ `src/app/(user)/my-page/delete-account/page.tsx` - 問題なし
- ✅ `src/app/(user)/layout.tsx` - 問題なし

#### Admin ページ（管理者専用）
- ✅ `src/app/admin/posts/page.tsx` - 修正完了（dynamic追加）
- ✅ `src/app/admin/users/page.tsx` - 修正完了（dynamic追加）
- ✅ `src/app/admin/tags/page.tsx` - 修正完了（dynamic追加）
- ✅ `src/app/admin/page.tsx` - 問題なし
- ✅ `src/app/admin/layout.tsx` - 問題なし

#### Root
- ✅ `src/app/layout.tsx` - 問題なし

---

## 品質チェック結果

### ✅ TypeScript型チェック
**実行**: `bun run typecheck`
**結果**: エラーなし

### ✅ Biomeチェック
**実行**: `bun run lint:check`
**結果**: 407ファイルチェック完了、エラーなし

### ✅ コミット準備完了
すべての品質チェックをクリアしているため、安全にコミット可能です。

---

## まとめ

### ✅ 修正完了
**極めて重大なセキュリティリスクを含むすべての問題を修正しました**

**修正サマリー**:
- 🔴 極大リスク: 1件 → **0件（修正完了）**
- ⚠️ 大リスク: 4件 → **0件（修正完了）**
- ℹ️ 中リスク: 0件
- ✅ 合計: **5ファイルを修正**

### 🎉 セキュリティ状態
- ISR + 認証分岐によるデータ漏洩リスク: **解消**
- 認証必須ページのキャッシュ漏洩リスク: **解消**
- 管理者専用データのキャッシュ漏洩リスク: **解消**

### 📋 次のステップ
1. ✅ すべての修正完了
2. ✅ 品質チェック完了
3. 💡 推奨: コミット後、本番環境でも動作確認を実施
4. 💡 継続: 新規ページ追加時は `/check-cache-security` を実行

---

## 参考ドキュメント

- [Next.js Caching](https://nextjs.org/docs/app/building-your-application/caching)
- [Data Fetching Patterns](https://nextjs.org/docs/app/building-your-application/data-fetching/patterns)
- [Security Best Practices](https://nextjs.org/docs/app/building-your-application/data-fetching/security)
- 設計書: `docs/plan/check-cache-security.md`
- スキル定義: `.claude/skills/check-cache-security/SKILL.md`

---

**最終チェック日時**: 2026-01-20 14:01:06
**ステータス**: ✅ すべてのセキュリティリスク解消済み
