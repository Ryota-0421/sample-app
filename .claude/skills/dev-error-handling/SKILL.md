---
name: dev-error-handling
description: tRPC + Prismaのエラーハンドリングパターンを提供します。「エラーハンドリングは？」「エラー処理の書き方は？」「TRPCErrorの使い方は？」「Prismaエラーの変換方法は？」「フロントエンドでのエラー表示は？」といったエラーハンドリング実装に最適です。
---

# エラーハンドリングスキル

このスキルは、tRPC + Prisma環境でのエラーハンドリングパターンを提供します。
サーバーサイドのエラー分類・変換から、フロントエンドでのエラー表示までをカバーします。

## いつ使用するか

- 「エラーハンドリングは？」「エラー処理の書き方は？」
- 「TRPCErrorの使い方は？」
- 「Prismaエラーの変換方法は？」
- 「フロントエンドでのエラー表示は？」
- 「エラーメッセージをトーストで出したい」
- 「NotFoundの処理はどうする？」

## 事前読み込みファイル

- `server/lib/errors.ts`（エラークラス定義）
- `server/lib/transaction.ts`（トランザクション型）

## dev-apiスキルとの関係

`dev-api`スキルでAPI実装する際のエラーハンドリングパターンとして参照されます。

---

## エラークラス体系

`server/lib/errors.ts` に定義済みのエラークラス：

```
AppError (基底クラス: TRPCError拡張)
├── ValidationError      (400 BAD_REQUEST)     入力値の検証失敗
├── DomainError          (400 BAD_REQUEST)     ドメインルール違反
├── BusinessError        (400 BAD_REQUEST)     ビジネスルール違反 (errorCode付き)
├── AuthenticationError  (401 UNAUTHORIZED)    未認証
├── AuthorizationError   (403 FORBIDDEN)       権限不足
├── NotFoundError        (404 NOT_FOUND)       リソース未検出
├── ConflictError        (409 CONFLICT)        ユニーク制約違反等
├── RateLimitError       (429 TOO_MANY_REQUESTS) レート制限
├── TransientError       (408 TIMEOUT)         一時的障害
├── ExternalServiceError (500 INTERNAL_SERVER_ERROR) 外部サービス障害
├── DatabaseError        (500 INTERNAL_SERVER_ERROR) DB操作エラー
└── InternalError        (500 INTERNAL_SERVER_ERROR) 予期しないエラー
```

---

## 使い分けガイド

### どのエラーを使うか

| 状況 | エラークラス | 例 |
|------|------------|-----|
| 入力値が不正 | `ValidationError` | メール形式が不正 |
| ドメインルール違反 | `DomainError` | 予約可能時間外 |
| ビジネスルール違反（コード付き） | `BusinessError` | 在庫不足、重複登録 |
| 未認証アクセス | `AuthenticationError` | セッション切れ |
| 権限不足 | `AuthorizationError` | admin専用機能へのアクセス |
| リソースが存在しない | `NotFoundError` | 指定IDのデータなし |
| ユニーク制約違反 | `ConflictError` | メールアドレス重複 |
| Prisma P2025エラー | `withNotFoundHandler` | update/deleteで対象なし |
| Prismaエラー全般 | `handlePrismaError` | 自動変換ユーティリティ |
| 外部API障害 | `ExternalServiceError` | Supabase、Resend等 |
| 一時的障害 | `TransientError` | タイムアウト、一時停止 |

---

## サーバーサイドパターン

### Repository層: withNotFoundHandler

update/deleteで対象レコードが存在しない場合にNotFoundErrorを投げる：

```typescript
import { withNotFoundHandler } from '../lib/errors'

export const exampleRepository = {
  async update(
    { id, data }: { id: string; data: Prisma.ExampleUpdateInput },
    tx: PrismaTransactionClient = prisma
  ) {
    return withNotFoundHandler('Example', () =>
      tx.example.update({ where: { id }, data })
    )
  },
}
```

### Router層: ビジネスロジックエラー

```typescript
import { BusinessError, NotFoundError } from '../lib/errors'

const userRouter = router({
  purchase: userProcedure
    .input(purchaseSchema)
    .mutation(async ({ input, ctx }) => {
      const item = await itemRepository.findUnique(input.itemId)
      if (!item) {
        throw new NotFoundError('商品')
      }
      if (item.stock < input.quantity) {
        throw new BusinessError('STOCK_SHORTAGE', '在庫が不足しています')
      }
      return await purchaseService.execute(ctx.userId, input)
    }),
})
```

### Service層: トランザクション + エラー変換

```typescript
import { handlePrismaError, ExternalServiceError } from '../lib/errors'

export const orderService = {
  async createOrder(userId: string, data: OrderInput) {
    try {
      return await prisma.$transaction(async (tx) => {
        const order = await orderRepository.create({ ...data, userId }, tx)
        await paymentService.charge(order)
        return order
      })
    } catch (error) {
      if (error instanceof AppError) throw error
      throw handlePrismaError(error)
    }
  },
}
```

### 外部サービス連携

```typescript
import { ExternalServiceError } from '../lib/errors'

async function sendEmail(to: string, subject: string, body: string) {
  try {
    await resend.emails.send({ from: FROM_EMAIL, to, subject, html: body })
  } catch (error) {
    throw new ExternalServiceError('Resend', error)
  }
}
```

---

## フロントエンドパターン

### tRPC mutation のエラーハンドリング

```tsx
import { notifications } from '@mantine/notifications'

const mutation = clientApi.example.user.create.useMutation({
  onSuccess: () => {
    notifications.show({
      title: '成功',
      message: '作成しました',
      color: 'green',
    })
  },
  onError: (error) => {
    notifications.show({
      title: 'エラー',
      message: error.message,
      color: 'red',
    })
  },
})
```

### エラー種別による分岐（必要な場合）

```tsx
onError: (error) => {
  if (error.data?.code === 'UNAUTHORIZED') {
    router.push('/login')
    return
  }
  if (error.data?.code === 'NOT_FOUND') {
    router.push('/404')
    return
  }
  notifications.show({
    title: 'エラー',
    message: error.message,
    color: 'red',
  })
}
```

---

## 実装チェックリスト

- [ ] エラークラスは `server/lib/errors.ts` から import（新規定義しない）
- [ ] Repository の update/delete では `withNotFoundHandler` を使用
- [ ] Service層で外部API呼び出し時は `ExternalServiceError` でラップ
- [ ] Service層のトランザクションで `handlePrismaError` を活用
- [ ] Router層でドメインルール違反は `DomainError` or `BusinessError` を使用
- [ ] フロントエンドでは `onError` で `notifications.show` を使用
- [ ] 認証エラー（401）時はログインページへリダイレクト
