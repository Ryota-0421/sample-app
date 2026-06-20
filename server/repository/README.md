# Repository

このディレクトリには、データアクセス層のRepository実装を格納しています。Repository パターンを採用し、データベース操作をカプセル化しています。
## 責務
- データアクセス
- CRUD操作
- トランザクション対応（Service層から渡されたtxを使用）

## やらないこと
- トランザクションの開始・管理（Service層の責務）

## アーキテクチャ概要

### Repository パターンの役割
- **データアクセスの抽象化**: Prisma ORMの操作をラップ
- **ビジネスロジックの分離**: ルーターからデータアクセスロジックを分離
- **再利用性**: 共通のデータ操作を一元管理
- **テスタビリティ**: モック化が容易で単体テストが書きやすい

### ディレクトリ構造
```
server/repository/
├── xxx.ts      # ドメインごとのRepository
```

## 設計原則

### 1. 単一責任の原則
各Repositoryは対応するテーブルのCRUD操作のみを担当

### 2. 型安全性
- Prismaの自動生成型（`Prisma.XxxCreateInput`, `Prisma.XxxUpdateInput`）を活用
- 戻り値の型を明示的に定義

### 3. 命名規則
標準的なCRUDメソッド名を採用：
- `create` - 新規作成
- `findMany` - 複数件取得
- `findUnique` - 単一件取得
- `findBy` - 条件に一致するデータを取得
- `update` - 更新
- `upsert` - 新規作成または更新
- `delete` - 削除


### 4. トランザクション対応
すべてのRepositoryメソッドは、デフォルト引数でトランザクションクライアントを受け取れるように実装：

```typescript
import type { PrismaTransactionClient } from '../lib/transaction'
import { prisma } from '~/prisma/prismaClient'

async create(data: CreateInput, tx: PrismaTransactionClient = prisma) {
  return tx.model.create({ data })
}
```

**重要な原則:**
- トランザクションは**Service層で管理**される
- Repository層は渡された`tx`を使用するだけ
- デフォルト引数として`prisma`を設定することで、txが渡されない場合は通常のprismaクライアントを使用

### 5. エラーハンドリング
- Prismaエラーは自動的に適切なエラークラスに変換される（Prismaミドルウェアによる）
- `update`/`delete`メソッドでは`withNotFoundHandler`を使用してP2025エラーをNotFoundErrorに変換する
- DB操作に関するエラー（NotFoundError）のみ明示的にthrowする。他のエラーはPrismaミドルウェアによる自動変換を使用する。

## Repository実装詳細

### user.ts（ユーザーRepository）

**インポート型:**
- `User` - ユーザーモデル型
- `Prisma.UserCreateInput` - 作成時の入力型
- `Prisma.UserUpdateInput` - 更新時の入力型

**メソッド:**
```typescript
create(data: Prisma.UserCreateInput, tx: PrismaTransactionClient = prisma): Promise<User>
findMany(tx: PrismaTransactionClient = prisma): Promise<User[]>
findUnique(id: string, tx: PrismaTransactionClient = prisma): Promise<User | null>
update({ id, data }, tx: PrismaTransactionClient = prisma): Promise<User>
delete(id: string, tx: PrismaTransactionClient = prisma): Promise<User>
```

**特徴:**
- IDは文字列型（Supabase認証IDと連携）
- ソート順：ID昇順

### post.ts（投稿Repository）

**インポート型:**
- `Post` - 投稿モデル型
- `Prisma.PostCreateManyInput` - 一括作成用の入力型
- `Prisma.PostUpdateInput` - 更新時の入力型

**メソッド:**
```typescript
create({ data, tagIds }, tx: PrismaTransactionClient = prisma): Promise<Post>
findMany(tx: PrismaTransactionClient = prisma): Promise<Post[]>
findManyWithSql(): Promise<Post[]>  // SQL実行のデモ用
findUnique(id: number, tx: PrismaTransactionClient = prisma): Promise<Post | null>
update({ id, data, tagIds }, tx: PrismaTransactionClient = prisma): Promise<Post>
delete(id: number, tx: PrismaTransactionClient = prisma): Promise<Post>
```

**特徴:**
- IDは数値型（自動増分）
- SQL直接実行の例も実装（`findManyWithSql`）
- ソート順：ID昇順

### realtime.ts（リアルタイムRepository）

**インポート型:**
- `Realtime` - リアルタイムモデル型
- `Prisma.RealtimeUpdateInput` - 更新時の入力型

**メソッド:**
```typescript
create(): Promise<Realtime>
findMany(): Promise<Realtime[]>
update({ id, data }): Promise<Realtime>
delete({ id }): Promise<Realtime>
```
## 使用例

### ルーターからの呼び出し

```typescript
// server/router/user.ts
import { userRepository } from '../repository/user'

export const userRouter = router({
  list: userProcedure.query(async () => {
    return await userRepository.findMany()
  }),
  
  create: userProcedure
    .input(userCreateSchema)
    .mutation(async ({ input }) => {
      return await userRepository.create(input)
    })
})
```

## 新しいRepositoryの追加方法

1. **Repositoryファイルの作成**
```typescript
// server/repository/example.ts
import type { Prisma, Example } from '@prisma/client'
import { prisma } from '~/prisma/prismaClient'
import type { PrismaTransactionClient } from '../lib/transaction'
import { withNotFoundHandler } from '../lib/errors'

export const exampleRepository = {
  async create(data: Prisma.ExampleCreateInput, tx: PrismaTransactionClient = prisma) {
    return tx.example.create({ data })
  },

  async findMany(tx: PrismaTransactionClient = prisma) {
    return tx.example.findMany({
      orderBy: { id: 'asc' }
    })
  },

  async findUnique(id: string, tx: PrismaTransactionClient = prisma) {
    return tx.example.findUnique({
      where: { id }
    })
  },

  // update/deleteではwithNotFoundHandlerを使用してP2025エラーをNotFoundErrorに変換
  async update(
    { id, data }: { id: string; data: Prisma.ExampleUpdateInput },
    tx: PrismaTransactionClient = prisma
  ) {
    return withNotFoundHandler('Example', () =>
      tx.example.update({
        where: { id },
        data
      })
    )
  },

  async delete(id: string, tx: PrismaTransactionClient = prisma) {
    return withNotFoundHandler('Example', () =>
      tx.example.delete({
        where: { id }
      })
    )
  }
}
```

2. **型定義の活用**
- 引数はPrismaの自動生成型を必ず使用
- 戻り値の型は定義しなくてOK

3. **命名規則の遵守**
- ファイル名：`{model}.ts`（単数形、小文字）
- エクスポート名：`{model}Repository`

## ベストプラクティス

### 1. 関心の分離
- Repositoryはデータアクセスのみを担当
- トランザクション管理はService層で実装
- ビジネスロジックはService層またはRouter層で実装
- 複雑なクエリはPrismaの機能を最大限活用

### 2. パフォーマンス最適化
```typescript
// 関連データの取得
async findWithPosts(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    include: { posts: true }
  })
}

// 選択的なフィールド取得
async findManyMinimal() {
  return prisma.user.findMany({
    select: { id: true, name: true }
  })
}
```

### 3. エラーハンドリング
#### Prismaエラーの自動変換フロー
```
Repository層でPrismaメソッド実行
    ↓
エラー発生
    ↓
Prismaミドルウェアで自動キャッチ
    ↓
エラーコードに応じて適切なエラークラスに変換
    ↓
Router層に伝播
    ↓
tRPCがクライアントに送信
    ↓
フロントエンドで自動処理（トースト表示、リダイレクト等）
```

#### 自動エラー変換（Prismaミドルウェア）
Prismaミドルウェアが自動的にエラーを変換するため、Repository層での個別処理は不要：

| Prismaエラー | 自動変換先 | 説明 |
|------------|-----------|------|
| P2002 | ConflictError | ユニーク制約違反 |
| P2025 | NotFoundError | レコード未検出 |
| P2003 | ValidationError | 外部キー制約違反 |
| その他 | DatabaseError | 不明なDBエラー |

#### Repository層でのエラー処理パターン

**1. 基本パターン（推奨）- エラーハンドリング不要**
```typescript
// ✅ Good - Prismaミドルウェアが自動変換
async create(data: Prisma.UserCreateInput) {
  return await prisma.user.create({ data })
}

async findUnique(id: string) {
  return await prisma.user.findUnique({ where: { id } })
}
```

**2. update/deleteでのP2025エラーハンドリング（推奨）**
```typescript
import { withNotFoundHandler } from '~/server/lib/errors'

// ✅ Good - withNotFoundHandlerでP2025をNotFoundErrorに変換
async update(
  { id, data }: { id: string; data: Prisma.UserUpdateInput },
  tx: PrismaTransactionClient = prisma
) {
  return withNotFoundHandler('ユーザー', () =>
    tx.user.update({
      where: { id },
      data
    })
  )
}

async delete(id: string, tx: PrismaTransactionClient = prisma) {
  return withNotFoundHandler('ユーザー', () =>
    tx.user.delete({
      where: { id }
    })
  )
}
```

**3. ビジネスロジックエラーの明示的throw**
```typescript
import { NotFoundError, ConflictError } from '~/server/lib/errors'

// ビジネスロジックに基づくエラー
async findUniqueOrThrow(id: string) {
  const user = await prisma.user.findUnique({ where: { id } })
  if (!user) throw new NotFoundError('ユーザー')  // 明示的にNotFoundError
  return user
}

// 複雑な条件でのエラー
async deleteWithCheck(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    include: { posts: { select: { id: true } } }
  })
  if (!user) throw new NotFoundError('ユーザー')
  if (user.posts.length > 0) {
    throw new ConflictError(
      `このユーザーには${user.posts.length}件の投稿があります。先に投稿を削除してください。`
    )
  }
  return await prisma.user.delete({ where: { id } })
}
```

**3. トランザクション対応の実装パターン**
```typescript
// Repository層：デフォルト引数でprismaを設定
async create(data: Prisma.UserCreateInput, tx: PrismaTransactionClient = prisma) {
  return tx.user.create({ data })
}

async findUnique(id: string, tx: PrismaTransactionClient = prisma) {
  return tx.user.findUnique({ where: { id } })
}

// Service層：トランザクションを管理
async createUserWithPost(userData: UserData, postData: PostData) {
  return await prisma.$transaction(async (tx) => {
    // Repository層にtxを渡す
    const user = await userRepository.create(userData, tx)
    const post = await postRepository.create(
      { ...postData, authorId: user.id }, 
      tx
    )
    return { user, post }
  })
}
```

**4. アンチパターン（避けるべき）**
```typescript
// ❌ Bad - 不要なtry-catch（Prismaミドルウェアで自動処理される）
async create(data: Prisma.UserCreateInput) {
  try {
    return await prisma.user.create({ data })
  } catch (error) {
    if (error.code === 'P2002') {
      throw new Error('ユーザーは既に存在します')  // ❌ Errorクラスを使わない
    }
    throw error
  }
}

// ❌ Bad - 汎用的なエラーメッセージ
async findUnique(id: string) {
  const user = await prisma.user.findUnique({ where: { id } })
  if (!user) throw new Error('エラーが発生しました')  // ❌ 具体的でない
  }
  return user
}
```

### 4. テスト考慮
- 各メソッドは単一の責任を持つ
- 依存性注入を考慮した設計
- モック化しやすい構造

## データベース操作のTips

### Prismaの高度な機能

1. **条件付き検索**
```typescript
async findByEmail(email: string) {
  return prisma.user.findUnique({
    where: { email }
  })
}
```

2. **ページネーション**
```typescript
async findManyPaginated(skip: number, take: number) {
  return prisma.post.findMany({
    skip,
    take,
    orderBy: { createdAt: 'desc' }
  })
}
```

3. **集計クエリ**
```typescript
async countPosts() {
  return prisma.post.count()
}
```

4. **Raw SQLの実行**
```typescript
async findWithRawSql() {
  return prisma.$queryRaw`
    SELECT * FROM "User" 
    WHERE created_at > ${new Date('2024-01-01')}
  `
}
```


## トランザクション使用時の重要事項

### Service層とRepository層の責務分担

```typescript
// ✅ Good - Service層でトランザクション管理
// server/service/post.ts
async deletePostWithRelations(id: number) {
  return await prisma.$transaction(async (tx) => {
    await postRepository.deletePostTags(id, tx)  // txを渡す
    await postRepository.delete(id, tx)          // txを渡す
  })
}

// ✅ Good - Repository層はデフォルト引数でprismaを設定
// server/repository/post.ts
async delete(id: number, tx: PrismaTransactionClient = prisma) {
  return tx.post.delete({ where: { id } })
}

// ❌ Bad - Repository層でトランザクション開始
async deleteWithRelations(id: number) {
  return await prisma.$transaction(async (tx) => {  // ❌ Repository層でトランザクション管理しない
    // ...
  })
}
```

### トランザクションが必要ないケース

```typescript
// ✅ Good - 単一操作はトランザクション不要
async updatePost(id: number, data: PostUpdateInput) {
  return await postRepository.update({ id, data })  // txなし
}

// ❌ Bad - 単一操作でトランザクション使用
async updatePost(id: number, data: PostUpdateInput) {
  return await prisma.$transaction(async (tx) => {  // ❌ 冗長
    return await postRepository.update({ id, data }, tx)
  })
}
```

## 注意事項

1. **UTC時刻の扱い**: `nowDateTime()`を使用してUTC時刻を設定
2. **型の一貫性**: Prisma型を必ず使用し、独自型定義は避ける
3. **非同期処理**: すべてのメソッドは`async/await`を使用
4. **エラークラス**: 必ず`server/lib/errors`から定義済みクラスを使用
5. **エラーメッセージ**: 日本語で具体的なメッセージを設定
6. **トランザクション**: Service層で管理、Repository層は受け取ったtxを使用するだけ
