---
name: database
description: Prismaスキーマ設計・マイグレーション・シードデータ作成・zodバリデーションスキーマを包括的に支援します。「DBスキーマを設計したい」「テーブル設計をしたい」「シードデータを作りたい」「zodスキーマを実装したい」「Prismaの書き方は？」といったデータベース関連タスクに最適です。
---

# データベース設計・実装スキル

このスキルは、Prismaスキーマ設計、マイグレーション、シードデータ作成、zodバリデーションスキーマを包括的に支援します。

## いつ使用するか

- 「DBスキーマを設計したい」「テーブル設計をしたい」
- 「schema.prismaを生成・更新したい」「要件からデータベースを設計して」
- 「Prismaスキーマを設計したい」「新しいテーブルを追加したい」
- 「マイグレーションの実行方法は？」「リレーションの定義方法は？」
- 「シードデータを作りたい」「テストデータを生成したい」「seed.tsを更新したい」
- 「zodスキーマを実装したい」「バリデーションルールの書き方は？」
- 「schema/の使い方は？」「Prismaの型とzodの型の対応は？」

## 事前読み込みファイル

- `docs/requirement/overview.md`
- `docs/requirement/features.md`
- `docs/requirement/screens.md`
- `prisma/schema.prisma`
- `prisma/generated/client/index.ts`（存在する場合）
- `const/testAccounts.ts`（シードデータ作成時）

---

## Part 1: スキーマ設計

要件定義書からデータベースのスキーマを分析・生成し、`prisma/schema.prisma`に保存します。

### 実行ステップ

1. 要件定義書を読み込む
2. **データ要件確認事項をユーザーにヒアリング**（後述）
3. データベースのスキーマを生成・更新する
4. 確認事項の結果を `schema.prisma` のコメントに反映する
5. 生成したスキーマを`prisma/schema.prisma`に保存する
6. 改善点・不明点をユーザーに投げかける（優先度: 極大/大/中/小/極小）

### 注意点
- authはsupabaseを使用するので、セッションやパスワードリセットトークンなど不要な項目は生成しない
- 論理削除は負債になるので基本的に避ける

### データ要件確認事項（スキーマ設計前に必ずユーザーへ確認）

要件定義書からだけでは判断できない以下の事項を、スキーマ設計に着手する前に必ずユーザーへヒアリングし、結果を `schema.prisma` のコメントとして残します。

#### 1. 暗号化対象データの特定

以下のカテゴリのデータが含まれていないかを要件定義書からスキャンし、該当しそうなフィールドがあれば**カラム単位で暗号化要否をユーザーに確認**します。

| カテゴリ | 例 | デフォルト方針 |
|---|---|---|
| 認証情報 | パスワード、APIキー、アクセストークン、シークレット | Supabase Auth管理外で扱う場合は**必ず暗号化** |
| 個人情報（PII） | メールアドレス、電話番号、住所、氏名、生年月日、マイナンバー | **要確認**（業界・契約による） |
| 機密情報 | 医療情報、決済情報（カード番号）、収入、社外秘文書 | **必ず暗号化**（PCI-DSS / 個人情報保護法 / 業法準拠） |

**確認テンプレート（ユーザーへ提示）**:
```
[暗号化要否の確認]
以下のフィールドが個人情報・機密情報に該当する可能性があります。
DBレベルでの暗号化（pgcrypto / アプリ層AES-GCM）が必要か確認をお願いします。

- User.email （メールアドレス）
- User.phoneNumber （電話番号）
- User.address （住所）
- Payment.cardLast4 （カード下4桁）

業界規制（個人情報保護法 / GDPR / PCI-DSS / 医療情報ガイドライン）や
顧客との契約で暗号化義務がある場合は明示してください。
```

**確認後、`schema.prisma` には以下の形式でコメントを残す**:

```prisma
model User {
  // 暗号化要否: 要（個人情報保護法準拠、アプリ層 AES-256-GCM）
  // 暗号化方式: アプリ層で暗号化してから保存（Repository層でencrypt/decrypt）
  email       String @unique // メールアドレス（暗号化対象、検索時はハッシュ化した emailHash カラムを利用）
  emailHash   String @unique // emailのSHA-256ハッシュ（検索用）

  // 暗号化要否: 不要（公開情報のため）
  displayName String // 表示名

  // 暗号化要否: 要（個人情報、アプリ層暗号化）
  phoneNumber String? // 電話番号（E.164形式、暗号化対象）
}
```

暗号化不要の場合も**「不要」と明示**してコメントに残す（後続レビューで判断根拠が分かるように）。

#### 2. 移行データの有無

新規構築なのか、既存システムからの移行を伴うかを確認します。移行を伴う場合は以下を**テーブル単位**で明らかにします。

**確認テンプレート（ユーザーへ提示）**:
```
[移行データの確認]
以下を教えてください。

1. 移行対象のテーブル/データはありますか？（はい / いいえ）
2. はいの場合：
   - 移行元システム（例: 旧ECサイト Shopify / 社内 Access DB / Salesforce / CSV手動入力）
   - 移行元データの取得方法（API / CSV export / DBダンプ / 手動入力）
   - スナップショット時点（例: 2026-06-01 00:00 JST 時点 / 移行直前のリアルタイム）
   - 移行対象レコード件数の見込み
   - データクレンジングの要否（重複/不正値/欠損の扱い）
```

**確認後、`schema.prisma` には以下の形式でコメントを残す**:

```prisma
// 顧客マスタ：受注・問い合わせの起点となる顧客情報
// 移行元: 旧ECサイト（Shopify Customer API）
// 移行方法: Shopify Admin API 経由で取得 → CSV変換 → prisma/migrations/data/customers.csv
// スナップショット: 2026-06-01 00:00 JST 時点
// 移行件数: 約 12,000 件
// クレンジング: email 重複は最新 updated_at を採用、phone は E.164 へ正規化
model Customer {
  id    String @id @default(cuid())
  ...
}

// 新規テーブル（移行データなし）
model Inquiry {
  ...
}
```

移行が**ない**場合も `// 新規テーブル（移行データなし）` と明示してコメントに残す。

#### 3. 確認結果のドキュメント化

ヒアリング結果は schema.prisma のコメントに加えて、`docs/requirement/data-requirements.md` にもサマリとして残すことを推奨：

```markdown
# データ要件確認事項

## 暗号化対象データ
| モデル.フィールド | 暗号化要否 | 方式 | 根拠 |
|---|---|---|---|
| User.email | 要 | アプリ層 AES-256-GCM | 個人情報保護法 |
| User.phoneNumber | 要 | アプリ層 AES-256-GCM | 個人情報保護法 |
| Payment.cardLast4 | 不要 | - | 下4桁のみのため非該当 |

## 移行データ
| モデル | 移行元 | 取得方法 | スナップショット時点 | 件数 |
|---|---|---|---|---|
| Customer | Shopify | Admin API → CSV | 2026-06-01 00:00 JST | 約 12,000 |
| Order | Shopify | Admin API → CSV | 2026-06-01 00:00 JST | 約 45,000 |
| Inquiry | - | - | - | 新規 |
```

### schema.prisma作成ルール

#### 命名・基本フィールド
- モデル名：単数形のパスカル（User, OrderItem）
- カラム内のモデル名：キャメルケース（user, users, orderItems）
- 必須フィールド（全モデル・中間含む）
    - id：文字列ID `String @id @default(cuid())`
    - 中間テーブルでもサロゲートキーとしてidをつける。その場合は外部キーはユニーク化 例：`@@unique([userId, postId])`
    - createdAt：`DateTime @default(now())`
    - updatedAt：`DateTime @updatedAt`
- 論理名・用途のコメント必須

#### ドキュメント記述ルール

##### モデル上部コメント（アクター・ユースケース）

```prisma
// [モデルの日本語名]：[モデルの説明]
// [操作名]：[アクター（ロール名）]が[画面名]で[操作内容]
model Example {
```

アクター表記：
- `ユーザー（USER）` — 認証済み一般ユーザー
- `管理者（ADMIN）` — 管理者ロール
- `投稿者本人` — リソースの所有者
- `誰でも` — 認証不要（publicProcedure）

##### フィールドコメント（制約・値域）

```prisma
title     String // タイトル（1-100文字）
content   String // 内容（1-10000文字）
email     String @unique // メールアドレス（email形式、小文字に正規化）
published Boolean @default(false) // 公開設定（true: 公開、false: 下書き）
```

##### インデックスコメント

```prisma
@@index([email]) // メールアドレスで検索（findUniqueを高速化）
@@unique([postId, tagId]) // 同じ投稿に同じタグは一つだけ
```

#### 正規化・非正規化
- 基本は正規化
- 1:1 の固定値の単一値は enum で表現可
- 1:多のプリミティブ値は配列（String[]/Int[]）

#### JSONの取り扱い
- 原則：JSON禁止（型安全・検索性低下）
- 例外としてログなどの拡張フィールド/スナップショット用途のみ

#### リレーション/中間テーブル
- 外部キーは明示：`@relation(fields:[...], references:[...], onDelete: ..., onUpdate: ...)`
- 中間テーブルも共通3点必須（id, createdAt, updatedAt）＋重複防止の複合ユニーク
- onDelete/onUpdate 方針を決めて記述（Cascade/Restrict/SetNull）

#### 制約
- 初期から入れる：@id / @unique / 必須は NOT NULL / FK / 基本的範囲CHECK
- NULL許容の理由をコメント

#### インデックス
- 手動で足す：WHERE/ORDER BY頻出列

### モデル作成フロー
1. 画面・機能からデータ列挙
2. **データ要件確認事項のヒアリング**（暗号化対象 / 移行データ）
3. 正規化
4. Enum/配列/テーブル判断
5. 必須制約セット
6. データ連携（onDelete,onUpdate方針）
7. コメント記入（**暗号化要否・移行情報を含める**）
8. インデックスと理由

### トランザクション設計
- @@unique でDBに判定させ、アプリは例外を業務エラーへ変換
- 競合処理が発生するテーブルについて、配列の場合はテーブル化、高頻度更新カラムを別テーブル化
- 単一DB・短時間＋競合がまれ：楽観ロック＆リトライ
- 単一DB・短時間＋競合が頻発：悲観ロック
- 分散 or 長時間：予約テーブルで仮押さえ→本確定

---

## Part 2: Prismaリファレンス

Prismaの詳細なコード例は `references/prisma-patterns.md` を参照してください。

---

## Part 3: シードデータ

要件定義書からユースケースを洗い出して、`prisma/seed.ts`のシードスクリプトを生成・更新します。

### 目的
- データ作成の手間を省いて開発体験を上げる
- ユースケースを網羅してバグを少なくする

### テストアカウント
`const/testAccounts.ts` を参照してください。
- シードスクリプトはこのファイルからテストアカウント情報を取得します
- Auth Provider（Supabase Auth）にテストアカウントを自動作成・同期します

### 実行ステップ

1. 要件定義書を読み込んでユースケースを整理
2. `prisma/seed.ts` を生成/更新
3. シードスクリプトを実行: `bun run db:seed`
4. データを確認
5. 改善点・不明点をユーザーに投げかける

### シードスクリプトパターン
```typescript
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  await prisma.comment.deleteMany()
  await prisma.post.deleteMany()
  await prisma.user.deleteMany()

  const admin = await prisma.user.create({
    data: { email: 'admin@if-tech.co.jp', name: 'Admin User', role: 'ADMIN' },
  })

  console.log('Seed data created:', { users: 1 })
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(async () => { await prisma.$disconnect() })
```

---

## Part 4: zodバリデーションスキーマ

zodの詳細なパターンは `references/zod-patterns.md` を参照してください。

---

## レビュー観点

### スキーマ設計
- [ ] 画面構成要素に漏れがないか
- [ ] 全モデルに id/createdAt/updatedAt
- [ ] 重複は @@unique で防止
- [ ] NULL可の理由コメントがある
- [ ] onDelete/onUpdate が明示・理由記載
- [ ] JSON禁止（例外のみ）
- [ ] 主要 WHERE/ORDER BY に最小限の indexとその理由
- [ ] **個人情報/認証情報/機密情報のフィールドに暗号化要否コメントが記載されている**
- [ ] **各モデルに移行データ有無のコメントが記載されている（移行ありの場合は移行元・取得方法・スナップショット時点・件数）**

### zodスキーマ
- [ ] zodでバリデーション定義
- [ ] 型をexport（`z.infer`使用）
- [ ] エラーメッセージは日本語
- [ ] Prisma Enumは`z.nativeEnum`
- [ ] DB型と一致
- [ ] any型を使用していない

### Prisma実装
- [ ] EnumはNativeEnum
- [ ] テーブル名は複数形（@@map）
- [ ] リレーションにはインデックス
- [ ] UUIDを使用（autoincrement禁止）
- [ ] マイグレーション実行済み
- [ ] Prisma Client生成済み
