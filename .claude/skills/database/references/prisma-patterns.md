# Prismaリファレンス

## 基本パターン

### モデル定義
```prisma
model User {
  id        String   @id @default(uuid())
  email     String   @unique
  name      String
  role      UserRole @default(USER)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  posts     Post[]
  @@map("users")
}
```

### Enum定義
```prisma
enum UserRole {
  USER
  ADMIN
  @@map("user_role")
}
```

### リレーション定義

**1対多（One-to-Many）**
```prisma
model Post {
  id       String @id @default(uuid())
  authorId String
  author   User   @relation(fields: [authorId], references: [id], onDelete: Cascade)
  @@index([authorId])
}
```

**多対多（明示的中間テーブル推奨）**
```prisma
model PostTag {
  postId String
  tagId  String
  post   Post   @relation(fields: [postId], references: [id], onDelete: Cascade)
  tag    Tag    @relation(fields: [tagId], references: [id], onDelete: Cascade)
  @@id([postId, tagId])
  @@index([tagId])
}
```

**1対1（One-to-One）**
```prisma
model Profile {
  id     String @id @default(uuid())
  bio    String
  userId String @unique
  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)
}
```

### 型マッピング
```prisma
model Post {
  title       String                          // VARCHAR(191)
  content     String    @db.Text              // TEXT
  count       Int       @default(0)           // INTEGER
  published   Boolean   @default(false)       // BOOLEAN
  publishedAt DateTime?                       // TIMESTAMP
  metadata    Json?                           // JSON
}
```

## 重要な実装ルール

1. **EnumはNativeEnumを使用**
2. **テーブル名は複数形（@@map）**
3. **リレーションには必ずインデックス**
4. **onDelete動作を明示**
5. **createdAt/updatedAtを設定**
6. **UUIDを使用（autoincrement禁止）**
7. **長いテキストは@db.Text**

## マイグレーション

```bash
bun run db:migrate        # マイグレーション作成・実行
bun run db:generate       # Prisma Client生成
bun run db:reset          # DBリセット（開発環境のみ）
bun run db:studio         # Prisma Studio起動
```
