---
description: React のコンポーネント作成および状態管理に関するルール。TypeScript実装、不要な useState/useEffect の排除、useMemo/useCallback の活用を定義。
paths: src/**/*.tsx, native/**/*.tsx
---

# React のルール

## 基本ルール

- コンポーネントは常に TypeScript で実装し、**React.FC の型指定は行わず、const で定義**する
- 宣言的な JSX を記述し、レンダリングロジックはシンプルに保つ
- 不要な useState や useEffect の使用は避け、**computed state、useMemo、useCallback** を活用
- DOM の直接操作は避け、React の状態管理と再レンダリングロジックに従う
- データの更新・削除・送信などのミューテーション操作を行うボタンには**必ず二重クリック防止処理**を実装
- フォーム検証は **Zod と react-hook-form** を組み合わせて行う
- このプロジェクトでは `src/app/api` を使用せず、`/server/router` に定義した **tRPC ルーター**を利用
- コンポーネントとスタイリングには **Mantine UI** を使用

## コンポーネントファイルの命名規則

ファイル名とコンポーネント名をアッパーキャメルケースに統一する

```tsx
❌ Bad
export const hoge_page = () => { ... }

⭕ Good
export const HogePage = () => { ... }
```

## コンポーネントの書き方を統一

**順序**: import → type → 定数 → コンポーネント宣言（変数・フック → 関数 → JSX）

```tsx
// import 記載箇所
import { useState } from 'react'

// ファイル内で使用する型宣言
type HogeParams = {
  name: string
  value: string
}

// 定数宣言
const HOGE_CONST = 'HogeHoge'

// コンポーネント宣言
export const HogeComponent = () => {
  // 変数、フック、use~ 系
  const [msg, setMsg] = useState<string>('')

  // コンポーネント内関数
  const handleButtonClick = useCallback(async (e) => {
    // ...
  }, [])

  const convertDate = useCallback((date) => {
    // ...
  }, [])

  // JSX部
  return <Text>...</Text>
}
```

## useMemo / useCallback の活用

**イベントハンドラには useCallback、データの加工には useMemo を使用**

```tsx
❌ Bad
const handlerClick = () => {
  console.log('done click')
}
const sortedRows = srcData.sort((a, b) => a > b)

⭕ Good
// イベントハンドラは useCallback
const handlerClick = useCallback(() => {
  console.log('done click')
}, [])

// データの加工は useMemo
const sortedRows = useMemo(() => {
  return srcData.sort((a, b) => a > b)
}, [srcData])
```

**理由**: 画面の再描画で関数自体の再生成を防ぎ、ページの処理効率を上げる

## React Server Components の活用

### サーバーコンポーネント
- ファイル冒頭に `'use client'` を記載しない、または `'use server'` を記載
- データベースからの読み込み専用データ取得
- セッションデータに含まれる情報を利用

### クライアントコンポーネント
- ファイル冒頭に `'use client'` を記載
- 頻繁に更新する必要があるデータリスト
- LocalStorage/SessionStorage を利用する場合

## 二重クリック防止処理は必須

Mantine UI の LoadingOverlay を活用する

```tsx
const [isLoading, setIsLoading] = useState(false)

const handleSubmit = async () => {
  setIsLoading(true)
  try {
    await api.create(data)
  } finally {
    setIsLoading(false)
  }
}

return (
  <>
    <LoadingOverlay visible={isLoading} />
    <Button onClick={handleSubmit}>送信</Button>
  </>
)
```

## Props のドリリングを避ける

- 同じ引数をページから数えて 3 段階以上ドリリングしている場合はコンポーネント構造を見直す
- グローバルな状態は Zustand で管理

## tRPC クライアント

### useQuery は取得のみ、useMutation は更新・削除

```tsx
❌ Bad - 取得で useMutation を使用
const { mutate } = clientApi.user.getList.useMutation()

⭕ Good - 取得は useQuery
const { data, isLoading } = clientApi.user.getList.useQuery()
```

### 画面上で取得したデータを別の state に保存しない

```tsx
❌ Bad
const [userList, setUserList] = useState<User[]>([])
const { data } = clientApi.user.getList.useQuery()

useEffect(() => {
  if (data) {
    setUserList(data)
  }
}, [data])

⭕ Good - data を直接使用
const { data: userList, isLoading } = clientApi.user.getList.useQuery()
```

### isLoading を活用する

```tsx
const { data, isLoading } = clientApi.user.getList.useQuery()

return (
  <>
    <LoadingOverlay visible={isLoading} />
    <Table>{/* ... */}</Table>
  </>
)
```
