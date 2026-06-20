---
description: TypeScript のルール。any型の排除、型定義は type の使用、undefined の使用、Union型の活用、定数定義、Zodによる型安全性を定義。
paths: **/*.{ts,tsx}
---

# TypeScript のルール

## 基本ルール

- すべてのコードで TypeScript を使用し、**any 型は一切使用しない**
- 型定義は **interface ではなく type** を用いて統一する
- **null ではなく undefined** を使用し、一貫性を保つ
- **Enum 型の使用を避け、Union 型**を活用する
- 定数は **as const satisfies** を用いて定義し、型安全性を提供する
- Zod を使用して入力スキーマを定義し、堅牢な型チェックを行う

## type vs interface

**理由**: 扱い方が異なるため統一すべき。class を使った実装をしないので type に統一。

```tsx
❌ Bad
interface User {
  id: string
  name: string
}

⭕ Good
type User = {
  id: string
  name: string
}
```

## undefined vs null

**このプロジェクトでは undefined を使用することで統一します。**

**理由**:
- TypeScript の型システムと相性が良い（オプショナルプロパティは自動的に undefined）
- null と undefined を混在させると、両方をチェックする必要がありコードが複雑化
- React Hooks や React Query など、主要ライブラリで undefined が標準的に使用されている

```tsx
⭕ Good
type User = {
  id: string
  name: string
  email?: string  // undefined を許容
}
const user: User = { id: '1', name: 'John' }

❌ Bad
type User = {
  id: string
  name: string
  email: string | null  // null を使用
}
```

**例外的に null を使用するケース**:
- データベースの NULL 値と明示的に区別する必要がある場合
- 外部 API が null を返す場合（ただし、取得後に undefined に変換することを検討）

## Enum 禁止、Union 型を使用

**理由**: Enum は予期しない動作を引き起こす可能性があるため。

```tsx
❌ Bad
enum Language {
  Japanese, // 0
  English,  // 1
  Chinese   // 2
}

⭕ Good
type Language = 'Japanese' | 'English' | 'Chinese'
```

参考: [なぜ enum の利用が推奨されないのか？](https://qiita.com/saba_can00/items/696baa5337eb10c37342)

## 定数は as const satisfies

**理由**: hover したときに型の詳細が表示されるため。

```tsx
❌ Bad
const plans: { value: string; label: string }[] = [
  { value: 'ALL', label: '全て' },
  { value: 'FREE', label: '無料コンテンツ' },
  { value: 'PREMIUM', label: '有料コンテンツ' }
]

⭕ Good
export const PLANS = [
  { value: 'ALL', label: '全て' },
  { value: 'FREE', label: '無料コンテンツ' },
  { value: 'PREMIUM', label: '有料コンテンツ' }
] as const satisfies readonly { value: string; label: string }[]
```

※定数はアッパースネークケース

## typeof を使用してインスタンスから型を取得

```tsx
import { useState } from 'react'
import Sample from 'sample'

export default function DefaultPage() {
  const [sample, setSample] = useState<typeof Sample | undefined>(undefined)
  // ...
}
```

## @ts-ignore の使用

**最終手段としてのみ使用を許可**

- 利用する場合は作業者の独断 NG、必ずテックリード・シニアエンジニアに相談
- 量が多い場合は、tsconfig で除外も視野に入れる

```tsx
export default function DefaultPage() {
  // ライブラリとして不整合が発生するため、チェック除外にする
  // 理由: [具体的な理由を記載]
  // @ts-ignore
  const getSample = ...
}
```

## コード品質チェックは必須

### Biome による自動チェック

このプロジェクトでは、ESLint と Prettier の代わりに **Biome** を使用しています。

**コーディング規約**:
- インデント: 2スペース
- 引用符: シングルクォート
- セミコロン: なし
- 行の長さ: 80文字

**実行コマンド**:
```bash
# チェックのみ（エラーを表示）
bun run lint:check

# 自動修正
bun run lint:fix

# 型チェック
bun run typecheck
```

**必須ルール**:
- ts/tsx ファイルを変更した場合は、**必ず** `bun run typecheck` と `bun run lint:check` を実行する
- コミット前に simple-git-hooks が自動実行されるため、エラーがあるとコミットできない
- **推奨**: 実装完了後は checker サブエージェントを呼び出して、自動チェックを実行する

**Biome の設定**:
- 設定ファイル: `biome.json`
- 無視ファイル: `.next`, `node_modules`, `.contentlayer`, `@types/nextjs-routes.d.ts` など
