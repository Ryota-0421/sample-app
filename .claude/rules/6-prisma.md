---
description: Prisma のルール。Prismaスキーマに基づく型の活用、select の使用、トランザクション利用を定義。
paths: prisma/**/*.prisma, server/**/*.{ts,tsx}
---

# Prisma のルール

## 基本ルール

- Prisma スキーマで定義した **model の型や enum の型・値をそのまま利用**する
- 必要なデータのみを取得するため、**include ではなく select を使用**する
- トランザクション内で 1 件ずつ取得する処理を記載しない
- ビューの利用も検討する

## Prisma スキーマの model の型を利用

```tsx
❌ Bad
type User = {
  id: string
  name: string
  // ...
}

⭕ Good
import type { User } from '@prisma/client'
```

## Prisma スキーマの enum の型・値を利用

### Union型として利用
```tsx
import type { $Enums } from '@prisma/client'
const hoge: $Enums.Hoge = 'hoge'
```

### 値として利用
```tsx
import { $Enums } from '@prisma/client'
const hoge = $Enums.Hoge
```

## 必要なデータのみ DB から取得する

**理由**: `include` でデータを取得すると、指定した階層すべてのデータを取得してしまい、使用しすぎると処理が重たくなる可能性がある。`select` を使用し、必要なデータのみを取得するのが望ましい。

```tsx
❌ Bad - include ですべてのフィールドが取得される
return prisma.gachaEvent.findMany({
  include: {
    gachaEventItems: {
      include: {
        item: true
      }
    },
    category: true,
    gachaPlays: {
      include: {
        userItems: true
      }
    }
  }
})

⭕ Good - select で必要な値のみ取得
return prisma.gachaEvent.findMany({
  select: {
    id: true,
    name: true,
    category: true,
    gachaEventItems: {
      select: {
        item: true
      }
    },
    gachaPlays: {
      select: {
        userItems: true
      }
    }
  }
})
```

## 一度に複数のテーブルの C/U/D 処理を行う場合は Prisma Transaction を必須使用

**理由**: 一連の処理を行う途中で例外が発生した場合、トランザクション内で処理しないと各処理でコミットが行われ、ロールバックが効かなくなるため。

```tsx
await prisma.$transaction(async (tx) => {
  await tx.user.create({ data: userData })
  await tx.post.create({ data: postData })
})
```
