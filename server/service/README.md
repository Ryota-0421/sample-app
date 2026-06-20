# サービス層

サービス層は、集約処理、共通化、外部API呼び出し、トランザクション管理を担当します。

## アーキテクチャ
```
Router → Service → Repository → Database
　　　　　　　↓
          Core/libなど
```

- **Router**: リクエストの受付、バリデーション、認可、レスポンスの返却
- **Service**: 集約処理、共通化、外部API呼び出し、トランザクション管理
- **Repository**: データアクセス
- **Core**: ピュアなビジネスロジック、計算処理

ファットコントローラー（Routerが盛々）にならないよう、サービス層が存在します。
ファットコントローラーにならない単純処理ならRouter→RepositoryでOK。

### サービス層の責務

サービス層が担当する処理：
- 複数のリポジトリを組み合わせた処理
- 共通化処理
- 外部API呼び出し
- ライブラリ呼び出し
- DBトランザクション制御

**重要**: Service層でPrismaを直接使用してはいけません。データアクセスは必ずRepository層を経由してください。


### ディレクトリ構成 例
```
server/
├── service/        # サービス層
│   ├── post.ts     # 投稿関連のビジネスロジック
│   └── author.ts   # 著者関連のビジネスロジック
├── repository/     # リポジトリ層
│   ├── post.ts     # 投稿のデータアクセス
│   ├── tag.ts      # タグのデータアクセス
│   └── user.ts     # ユーザーのデータアクセス
└── lib/
    └── transaction.ts  # トランザクション型定義
```

## トランザクションの実装方法

### トランザクション使用の原則

**重要**: 冗長なトランザクションは避けてください。

#### トランザクションが不要なケース
- **単一のPrisma操作**: `create`、`update`、`delete`など
- **読み取り専用の操作**: `findMany`、`findUnique`など
- **存在確認のみ**: 楽観的ロックで対応可能

#### トランザクションが必要なケース
- **複数テーブルの更新**: 削除→作成などの複数ステップ
- **データ整合性が重要**: 複数の関連データを同時に更新
- **ロールバックが必要**: エラー時に全体を取り消す必要がある

### 楽観的ロックの推奨

存在確認のためだけにトランザクションを使用するのは避けてください：

```typescript
// ❌ 悪い例：存在確認のためにトランザクションを使用
async updatePost(id: number, data: PostUpdateInput) {
  return await prisma.$transaction(async (tx) => {
    const post = await postRepository.findUnique(id, tx)
    if (!post) throw new NotFoundError('投稿')
    return await postRepository.update({ id, data }, tx)
  })
}

// ✅ 良い例：楽観的にエラーハンドリング
async updatePost(id: number, data: PostUpdateInput) {
  return await postRepository.update({ id, data })
}
```

### 基本的な使い方

```typescript
import { prisma } from '~/prisma/prismaClient'
import { postRepository } from '../repository/post'
import { tagRepository } from '../repository/tag'

// トランザクションを使用した処理
async function createPostWithTags(data, tagIds) {
  return await prisma.$transaction(async (tx) => {
    // リポジトリメソッドの第2引数にtxを直接渡す
    const post = await postRepository.create(data, tagIds, tx)
    
    // 他のリポジトリも同じtxを使用
    await tagRepository.connectPostTags(post.id, tagIds, tx)
    
    return post
  })
}
```

### リポジトリメソッドのインターフェース

すべてのリポジトリメソッドは統一されたインターフェースを持ちます：

```typescript
// パターン1: 引数なし（txのみ）
async findMany(tx?: PrismaTransactionClient)

// パターン2: 単一のデータ引数
async findUnique(id: number, tx?: PrismaTransactionClient)
async delete(id: string, tx?: PrismaTransactionClient)

// パターン3: 複数のデータ引数はオブジェクト形式
async findManyByIdsAndAuthor(
  {
    postIds,     // データ引数1
    authorId     // データ引数2
  }: {
    postIds: number[]
    authorId: string
  },
  tx?: PrismaTransactionClient  // 最後の引数は常にトランザクション
)

// パターン4: 既存のオブジェクト形式
async update(
  { id, data }: { id: number; data: UpdateInput },
  tx?: PrismaTransactionClient
)

// パターン5: 作成メソッド
async create(
  {
    data,
    tagIds    // オプショナルな関連データ
  }: {
    data: Prisma.PostCreateInput
    tagIds?: number[]
  },
  tx?: PrismaTransactionClient
)
```

### トランザクションのベストプラクティス

#### 1. 複数のDB操作が必要な場合のみトランザクションを使用

```typescript
// ❌ 悪い例1：単一操作なのにトランザクション使用
async createPost(data: PostCreateInput) {
  return await prisma.$transaction(async (tx) => {
    return await postRepository.create(data, tx)  // 単一操作
  })
}

// ❌ 悪い例2：Service層でPrismaを直接使用（責務違反）
async deletePostWithRelations(id: number) {
  return await prisma.$transaction(async (tx) => {
    // ❌ Service層でデータアクセス - Repository層の責務を侵害！
    await tx.postTag.deleteMany({ where: { postId: id } })
    await tx.post.delete({ where: { id } })
    // データアクセスはRepository層で行うべき
  })
}

// ❌ 悪い例3：トランザクション内でRepositoryにtxを渡し忘れ
async updatePostWithTags(id: number, data: PostUpdateInput, tagIds: number[]) {
  return await prisma.$transaction(async (tx) => {
    // ❌ txを渡し忘れ - トランザクション外で実行される
    await postRepository.deletePostTags(id)  // tx引数なし
    await postRepository.createPostTags(id, tagIds)  // tx引数なし
    return await postRepository.update({ id, data })  // tx引数なし
  })
}

// ✅ 良い例：複数操作でtxを正しく使用
async deletePostWithRelations(id: number) {
  return await prisma.$transaction(async (tx) => {
    await postRepository.deletePostTags(id, tx)  // txを渡す
    await postRepository.delete(id, tx)          // txを渡す
    // 全ての操作がトランザクション内で実行される
  })
}
```

#### 2. サービス層でのみトランザクションを管理

```typescript
// ✅ サービス層でトランザクション管理
export const postService = {
  async updatePostWithTags(id, data, tagIds) {
    return await prisma.$transaction(async (tx) => {
      // ビジネスロジックとトランザクション境界を定義
      const post = await postRepository.findUnique(id, tx)
      if (!post) throw new NotFoundError('投稿')
      
      await postRepository.update({ id, data, tagIds }, tx)
      return post
    })
  }
}

// ✅ リポジトリ層は純粋なデータアクセス
export const postRepository = {
  async update({ id, data, tagIds }, tx?: PrismaTransactionClient) {
    const client = tx || prisma
    // データアクセスロジックのみ
    return client.post.update({ where: { id }, data })
  }
}
```

#### 3. エラーハンドリング

トランザクション内でエラーが発生すると自動的にロールバックされます：

```typescript
async bulkUpdateWithValidation(postIds: number[]) {
  return await prisma.$transaction(async (tx) => {
    for (const id of postIds) {
      const post = await postRepository.findUnique(id, tx)
      
      // バリデーションエラーで全体がロールバック
      if (!post) {
        throw new NotFoundError(`投稿ID ${id} が見つかりません`)
      }
      
      await postRepository.update({ id, data: { /* ... */ } }, tx)
    }
  })
}
```


## 実装例

### 投稿サービス (post.ts)

実際の実装例を参照：

- `createPostWithTags`: 投稿とタグの同時作成
- `updatePostWithTags`: 投稿とタグの更新
- `deletePostWithRelations`: 関連データを含む削除
- `bulkUpdatePublishStatus`: 複数投稿の一括更新
- `replacePostTags`: タグの置換

これらの実装は全て：
1. サービスメソッドはデータに関する引数を受け取る
2. トランザクション内で複数のリポジトリメソッドを呼び出す
3. リポジトリメソッドには：
   - 複数引数の場合はオブジェクト形式で渡す
   - 最後の引数として`tx`を渡す
4. エラー時は自動的にロールバック

### 呼び出し例

```typescript
// サービス層での呼び出し
return await prisma.$transaction(async (tx) => {
  // 単一引数の場合
  const post = await postRepository.findUnique(id, tx)
  
  // 複数引数の場合（オブジェクト形式）
  const posts = await postRepository.findManyByIdsAndAuthor(
    { postIds, authorId },
    tx
  )
  
  // 作成の場合
  const newPost = await postRepository.create(
    { data, tagIds },
    tx
  )
  
  // タグの関連付け
  await tagRepository.connectPostTags(
    { postId, tagIds: newTagIds },
    tx
  )
})
```
