---
description: Next.js のルール。サーバーコンポーネントでのデータ取得、SSRの優先、'use client' の最小化、Promise.all による並列処理を定義。
paths: src/**/*.{ts,tsx}
---

# Next.js のルール

## 基本ルール

- Next.js の **App Router** を使用し、サーバーコンポーネントでのデータ取得を優先
- フレームワーク依存の export default は、Next.js のページコンポーネントなど例外的なケースのみ使用
- **'use client' を最小限**にし、サーバーコンポーネントと SSR を優先する
- 複数の非同期処理がある場合は、**Promise.all を利用して並列処理**
- **window.location の使用は厳禁**とし、next/navigation のモジュールから遷移させる

## Promise.all で並列取得

**理由**: await で処理が一停止するため遅くなる。独立した操作を同時に実行することで全体の実行時間を短縮。

```tsx
❌ Bad - 順次取得
const CategoryPage = async () => {
  const caller = await serverApi()

  const gachaEvents = await caller.gachaEvent.listByCategory({
    categorySlug: 'pokemon'
  })
  const categories = await caller.category.list()
  const announcements = await caller.announcement.list()

  return <GachaEventList {...} />
}

⭕ Good - 並列取得
const CategoryPage = async () => {
  const caller = await serverApi()

  const [gachaEvents, categories, announcements] = await Promise.all([
    caller.gachaEvent.listByCategory({ categorySlug: 'pokemon' }),
    caller.category.list(),
    caller.announcement.list()
  ])

  return <GachaEventList {...} />
}
```

**注意**:
- Prisma で記載された取得クエリは、データ取得までに秒単位かかる可能性があるため、個々のクエリの実行時間を測定した上で採用する
- アクセスしても画面が真っ白な状態が続くようなら、クエリの実行時間を疑う

## window.location の使用を厳禁

```tsx
❌ Bad
window.location.assign('/project-list')

⭕ Good - クライアントコンポーネント
import { useRouter } from 'next/navigation'
//...
const router = useRouter()
//...
router.push('/project-list')

⭕ Good - サーバーコンポーネント（リダイレクトのみ）
import { redirect } from 'next/navigation'
//...
redirect('/login')
```

**理由**: ローカル環境とデプロイ環境で遷移に差異が出るため
