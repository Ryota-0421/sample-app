# Schemas

このディレクトリには、アプリケーション全体で使用されるZodスキーマ定義を格納しています。

## 使用目的
/server/routerやフロントエンドのフォームの入力チェックに利用します。

## コード概要

各スキーマファイルは以下の構成に従っています：
- Zodを使用したバリデーションスキーマの定義
- Prismaの自動生成型との整合性チェック（`satisfies`を使用）
- TypeScript型の自動推論（`z.infer`を使用）

## スキーマ設計パターン

### 基本構造

```typescript
import { z } from 'zod'
import type { Prisma } from '@prisma/client'

// スキーマ定義（Prisma型でチェック）
export const xxxSchema = z.object({
  // フィールド定義
}) satisfies z.ZodType<Prisma.XxxUncheckedCreateInput> // Prismaの型と一致することを保証 Unchecked系を使うと便利です。

// 型の推論
export type XxxSchema = z.infer<typeof xxxSchema>
```

### 命名規則
modelはモデル名をキャメルケースで表記します。
- ファイル名は`{model}.ts`とします。
- **作成スキーマ**: `{model}CreateSchema` - 新規作成時の入力検証
- **更新スキーマ**: `{model}UpdateSchema` - 更新時の入力検証（部分更新対応）
- **削除スキーマ**: `{model}DeleteSchema` - 削除時のID検証

## ファイル一覧

### post.ts
投稿（Post）モデルに関するスキーマ定義

- `postCreateSchema` - 投稿作成時の入力検証
  - `title`: 必須文字列
  - `content`: 必須文字列
  
- `postUpdateSchema` - 投稿更新時の入力検証
  - `id`: 必須数値
  - `title`: オプション文字列
  - `content`: オプション文字列
  
- `postDeleteSchema` - 投稿削除時のID検証
  - 数値型のID

## 使用例

### tRPCプロシージャでの使用

```typescript
import { postCreateSchema } from '@/schemas/post'

export const postRouter = createTRPCRouter({
  create: userProcedure
    .input(postCreateSchema)
    .mutation(async ({ input, ctx }) => {
      // inputは自動的に型付けされる
      return await ctx.db.post.create({
        data: input
      })
    })
})
```

### フォームバリデーションでの使用

```typescript
import { postCreateSchema } from '@/schemas/post'

// React Hook Formと組み合わせる場合
const form = useForm({
  resolver: zodResolver(postCreateSchema)
})
```

## Prisma型との整合性

`satisfies`演算子を使用してPrismaの自動生成型との整合性を保証しています：

- **メリット**:
  - データベーススキーマ変更時にTypeScriptの型エラーで検知可能
  - Prismaの型定義と一致することを保証
  - 型安全性を維持しながら柔軟なスキーマ定義が可能

- **注意点**:
  - タイムスタンプフィールド（`createdAt`, `updatedAt`）は通常除外
  - リレーションフィールドは必要に応じて定義

## ベストプラクティス

1. **型の再利用**: Prismaの型を活用して重複を避ける
2. **バリデーションルール**: ビジネスロジックに応じた適切な制約を設定
3. **エラーメッセージ**: 必要に応じてカスタムエラーメッセージを追加
4. **部分更新**: 更新スキーマでは`optional()`を活用
5. **型推論の活用**: `z.infer`で自動的に型を生成
6. **DB型チェック**: `satisfies`でDB型と一致することを保証
7. **Enumの扱い**: PrismaのEnumを参照する場合は`z.nativeEnum()`を使用

### Enumの使用例

Prismaで定義されたEnumをZodスキーマで使用する場合：

```typescript
import { z } from 'zod'
import { UserRole } from '@prisma/client'

// PrismaのEnumを使用
export const userSchema = z.object({
  role: z.nativeEnum(UserRole)
})

// OK: UserRole.ADMIN, UserRole.USER など
// NG: 文字列リテラルを直接定義すると型の一貫性が失われる
```

## 新しいスキーマの追加

新しいモデルのスキーマを追加する場合：

1. `/schemas/{model}.ts`ファイルを作成
2. Prismaの型をインポート
3. CRUD操作に対応するスキーマを定義
4. `satisfies`で型チェックを追加
5. 型をエクスポート