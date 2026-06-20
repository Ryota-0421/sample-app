# CRUD実装パターンリファレンス

## Schema層の実装（`schema/{model}.ts`）

**参照:** `schema/README.md`

**基本パターン：**
```typescript
import { z } from 'zod'
import type { Prisma } from '@prisma/client'

// Create schema - Prisma型で整合性チェック
export const {model}CreateSchema = z.object({
  // フィールド定義
}) satisfies z.ZodType<Prisma.XxxUncheckedCreateInput>

// Update schema - 部分更新対応
export const {model}UpdateSchema = z.object({
  id: z.number(),
  // optional()フィールド
})

// Delete schema
export const {model}DeleteSchema = z.number() // or z.string()

// 型の推論
export type XxxCreateSchema = z.infer<typeof {model}CreateSchema>
```

**命名規則:**
- ファイル名: `{model}.ts`（キャメルケース）
- スキーマ名: `{model}CreateSchema`, `{model}UpdateSchema`, `{model}DeleteSchema`

**重要なパターン:**
- `satisfies z.ZodType<Prisma.XxxUncheckedCreateInput>` でDB型との整合性を保証
- PrismaのEnumは `z.nativeEnum(XxxEnum)` を使用
- タイムスタンプ（`createdAt`, `updatedAt`）は通常除外

---

## Repository層の実装（`server/repository/{model}.ts`）

**参照:** `server/repository/README.md`

**基本パターン：**
```typescript
import type { Prisma, Example } from '@prisma/client'
import { prisma } from '~/prisma/prismaClient'
import type { PrismaTransactionClient } from '../lib/transaction'
import { withNotFoundHandler } from '../lib/errors'

export const exampleRepository = {
  async create(data: Prisma.ExampleCreateInput, tx: PrismaTransactionClient = prisma) {
    return tx.example.create({ data })
  },

  async findMany(tx: PrismaTransactionClient = prisma) {
    return tx.example.findMany({ orderBy: { id: 'asc' } })
  },

  async findUnique(id: string, tx: PrismaTransactionClient = prisma) {
    return tx.example.findUnique({ where: { id } })
  },

  // update/delete では withNotFoundHandler を使用
  async update(
    { id, data }: { id: string; data: Prisma.ExampleUpdateInput },
    tx: PrismaTransactionClient = prisma
  ) {
    return withNotFoundHandler('Example', () =>
      tx.example.update({ where: { id }, data })
    )
  },

  async delete(id: string, tx: PrismaTransactionClient = prisma) {
    return withNotFoundHandler('Example', () =>
      tx.example.delete({ where: { id } })
    )
  }
}
```

**命名規則:**
- ファイル名: `{model}.ts`（単数形、小文字）
- エクスポート名: `{model}Repository`
- メソッド名: Prisma踏襲（`create`, `findMany`, `findUnique`, `findBy`, `update`, `upsert`, `delete`）

**重要なパターン:**
- トランザクション対応: `tx: PrismaTransactionClient = prisma` デフォルト引数パターン
- エラーハンドリング: `update`/`delete` では `withNotFoundHandler` を使用してP2025エラーをNotFoundErrorに変換
- 戻り値の型は無理に定義しなくてOK（Prismaの自動推論を活用）

---

## Service層の実装（`server/service/{model}.ts`）- 必要な場合のみ

**参照:** `server/service/README.md`

**Service層が必要なケース:**
- 複数のリポジトリを組み合わせた処理
- 共通化処理
- 外部API呼び出し
- DBトランザクション制御

**Service層が不要なケース（Router→Repositoryで直接OK）:**
- 単純なCRUD操作
- 単一テーブルの操作

**基本パターン：**
```typescript
import { prisma } from '~/prisma/prismaClient'
import { exampleRepository } from '../repository/example'
import { relatedRepository } from '../repository/related'

export const exampleService = {
  async createWithRelations(data, relatedIds: number[]) {
    return await prisma.$transaction(async (tx) => {
      const example = await exampleRepository.create(data, tx)
      await relatedRepository.connectExamples(
        { exampleId: example.id, relatedIds },
        tx
      )
      return example
    })
  }
}
```

**重要な原則:**
- **Service層でPrisma直接使用禁止** — データアクセスは必ずRepository経由
- **トランザクション管理はService層の責務** — Repository層では開始しない
- **楽観的ロック推奨** — 存在確認のためだけにトランザクションを使わない
- **薄いサービスは不要** — 単純なCRUDはRouterから直接Repositoryを呼ぶ

---

## Router層の実装（`server/router/{model}.ts`）

**参照:** `server/router/README.md`

**権限階層構造パターン（必須）：**
```typescript
import { router } from '~/lib/trpc/trpc'
import { publicProcedure, userProcedure, adminProcedure } from '../middleware'
import { exampleRepository } from '../repository/example'
import { exampleCreateSchema, exampleUpdateSchema, exampleDeleteSchema } from '~/schema/example'
import type { inferProcedureOutput } from '@trpc/server'

// public: 認証不要
const publicRouter = router({
  list: publicProcedure.query(async () => {
    return await exampleRepository.findMany()
  })
})

// user: 認証済みユーザー向け
const userRouter = router({
  find: userProcedure
    .input(z.number())
    .query(async ({ input }) => {
      return await exampleRepository.findUnique(input)
    }),
  create: userProcedure
    .input(exampleCreateSchema)
    .mutation(async ({ input, ctx: { userId } }) => {
      return await exampleRepository.create({ ...input, authorId: userId })
    }),
  update: userProcedure
    .input(exampleUpdateSchema)
    .mutation(async ({ input: { id, ...data } }) => {
      return await exampleRepository.update({ id, data })
    }),
  delete: userProcedure
    .input(exampleDeleteSchema)
    .mutation(async ({ input: id }) => {
      return await exampleRepository.delete(id)
    })
})

// admin: 管理者権限のみ
const adminRouter = router({
  listAll: adminProcedure.query(async () => {
    return await exampleRepository.findMany()
  })
})

// 権限階層構造でエクスポート
export const exampleRouter = router({
  public: publicRouter,
  user: userRouter,
  admin: adminRouter
})

// queryのリターン型のみエクスポート（mutationは不要）
export type ExampleListOutput = inferProcedureOutput<typeof exampleRouter.public.list>
export type ExampleFindOutput = inferProcedureOutput<typeof exampleRouter.user.find>
```

**重要なパターン:**
- 権限階層構造: `public`/`user`/`admin` でグループ化（必須）
- `inputは schema/ からimport`（zodを直接定義しない）
- `inferProcedureOutput` による型エクスポート（queryのみ）
- procedureで認可条件分岐しない — procedureを分けてユーザー用・admin用を用意
- 自分のデータのみ: `userProcedure` + `ctx.userId` で絞り込み

---

## Router統合（新規モデルの場合）

`server/router/index.ts` にルーターを登録：
```typescript
import { exampleRouter } from './example'

export const appRouter = router({
  // 既存ルーター
  post: postRouter,
  user: userRouter,
  // 新規追加
  example: exampleRouter
})
```
