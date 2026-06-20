# zodバリデーションスキーマ

`schema/`ディレクトリにzodバリデーションスキーマを集約し、フロントエンドとバックエンドで共有します。

## ファイル構成
```
schema/
├── post.ts              # 投稿スキーマ
├── user.ts              # ユーザースキーマ
└── [table].ts           # テーブルごとにファイル分割
```

## 基本パターン

```typescript
import { z } from 'zod'

export const postCreateSchema = z.object({
  title: z.string().min(1, 'タイトルは必須です').max(100, 'タイトルは100文字以内です'),
  content: z.string().min(1, '本文は必須です').max(10000, '本文は10000文字以内です'),
  published: z.boolean().default(false),
})

export type PostCreateSchema = z.infer<typeof postCreateSchema>

export const postUpdateSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(100).optional(),
  content: z.string().min(1).max(10000).optional(),
  published: z.boolean().optional(),
})

export type PostUpdateSchema = z.infer<typeof postUpdateSchema>
```

## Enumとの対応
```typescript
import { PostStatus } from '@prisma/client'
z.nativeEnum(PostStatus)  // Prisma Enumはz.nativeEnumを使用
```

## 条件付きバリデーション
```typescript
export const postCreateSchema = z.object({
  published: z.boolean(),
  publishedAt: z.date().optional(),
})
  .refine(
    (data) => !(data.published && !data.publishedAt),
    { message: '公開する場合は公開日を指定してください', path: ['publishedAt'] }
  )
```

## バリデーションパターン集

```typescript
// 文字列
z.string().min(1, '必須です')
z.string().email()
z.string().url()
z.string().uuid()
z.string().regex(/^[a-zA-Z0-9]+$/)
z.string().toLowerCase()
z.string().trim()

// 数値
z.number().int()
z.number().positive()
z.number().min(0).max(100)
z.coerce.number()  // 文字列から数値に変換

// 日付
z.date()
z.string().datetime()  // ISO 8601文字列
z.coerce.date()        // 文字列からDateに変換

// 配列
z.array(z.string()).min(1).max(5)

// オブジェクト操作
z.object({ ... }).partial()             // 全フィールドoptional
z.object({ ... }).pick({ name: true })  // 特定フィールドのみ
z.object({ ... }).omit({ password: true })  // 特定フィールド除外
```

## 重要な実装ルール

1. **zodでバリデーション定義**: `export const schema = z.object({ ... })`
2. **型をexport**: `export type SchemaType = z.infer<typeof schema>`
3. **エラーメッセージは日本語**: `z.string().min(1, 'タイトルは必須です')`
4. **Prisma Enumは`z.nativeEnum`を使用**
5. **DB型との一致**: `String`→`z.string()`, `Int`→`z.number().int()`, `DateTime`→`z.date()`
6. **optionalとnullableの使い分け**: optional=undefined許容, nullable=null許容
