---
description: バックエンド実装の原則。tRPC Router、Repository、Service の責務分担と認可ルール。
paths: server/**/*.{ts,tsx}, schema/**/*.ts
---

# バックエンド実装の原則

## アーキテクチャ

```
ミドルウェア → コントローラー（Router） → （サービス） → リポジトリ → DB
```

- リポジトリパターンでデータアクセスを抽象化
- ビジネスロジックが複雑な場合はサービス層を追加
- トランザクション処理は必ず Prisma Transaction を使用

## 各層の責務

### Router (`/server/router`)
- リクエストを受け取り、リポジトリ/サービスを呼び出し、レスポンスを返す
- ドメインごとにファイル分割
- 認可レベルに応じた procedure を使用（`publicProcedure` / `userProcedure` / `adminProcedure`）
- Zod でバリデーション

### Service (`/server/service`)
- 複雑なビジネスロジックの実装
- トランザクション処理

### Repository (`/server/repository`)
- Prisma クライアントで DB 操作
- メソッド名は Prisma に準拠（`findMany`, `findUnique` 等）
- 引数・返り値は Prisma の自動生成型を利用

## 実装パターン・コード例

詳細な実装パターン（一覧取得、詳細取得、作成、更新、削除）は `dev-api` スキルを参照。
