---
name: migration-safety-check
description: >-
  Prismaマイグレーションを本番DBへ適用する前に、ロック・ダウンタイム・データ破壊リスクを検査します。`schema.prisma`差分と生成されたSQLを解析し、危険なパターン（NOT NULL追加、列削除、INDEX追加によるロック、列型変更）を検出、安全な代替手順を提示します。「マイグレーションをチェックして」「本番DB適用前のレビュー」「ダウンタイム回避」「Prismaマイグレーションのリスク確認」といった本番DB適用前の安全確認に最適です。
---

# マイグレーション安全性チェックスキル

このスキルは、`prisma/schema.prisma` の差分と `prisma/migrations/` 配下の生成SQLを解析し、  
**本番DB適用時に発生しうるロック・ダウンタイム・データ破壊** を検査します。  
危険なパターンを検出した場合、**段階適用での安全な代替手順** を提示します。

## いつ使用するか

- 「マイグレーションを本番に当てる前にチェックして」
- 「DB変更のリスクを確認したい」
- 「ダウンタイムが出ないか心配」
- 「NOT NULLを追加したい」「列を削除したい」「型を変えたい」
- 「INDEX を追加したい」「リネームしても大丈夫？」
- 「prisma migrate deploy する前に確認して」

## 事前読み込みファイル

- `prisma/schema.prisma`（現状）
- `prisma/migrations/<未適用>/migration.sql`（生成されたSQL）
- 直近のスキーマ差分: `git diff prisma/schema.prisma`
- 適用済みマイグレーション一覧: `prisma/migrations/` のディレクトリ
- `CLAUDE.md`（DB運用ルール）

## 前提：本プロジェクトのDB

- PostgreSQL（Supabase）
- Prisma ORM
- ユーザー数・データ規模はテーブルごとに異なる（事前にユーザーに大まかな規模を確認）

## 実行ステップ

### 0. タスク管理

`TaskCreate` で以下を管理:
1. schema.prisma 差分の取得
2. 生成SQLの解析
3. リスクパターン検出
4. テーブル規模の確認
5. 安全な代替手順の提示
6. 適用判断のレポート

### 1. 変更内容の取得

```bash
git diff main -- prisma/schema.prisma
```

未適用マイグレーションのSQLを確認:
```bash
ls -1 prisma/migrations/
# 該当ディレクトリの migration.sql を Read
```

### 2. リスクパターンの検査

以下のパターンを検出。**🔴=本番停止リスク／🟠=ロックリスク／🟡=要注意／🟢=安全**

| パターン | リスク | 説明 | 安全な代替 |
|---------|------|------|----------|
| `ALTER TABLE ... ADD COLUMN ... NOT NULL` (DEFAULTなし) | 🔴 | 既存行が無い場合のみ可。データありなら失敗 | ①NULL許容で追加 → ②バックフィル → ③NOT NULL付与 |
| `ALTER TABLE ... ADD COLUMN ... NOT NULL DEFAULT <値>` | 🟠 | PG11+では metadata-only だが、volatile default（`now()`等）はテーブル全行書き換え | 静的なdefault値を使う or 段階適用 |
| `DROP COLUMN` | 🔴 | アプリが旧列を参照していたら即障害 | ①コードから参照を消す → ②本番デプロイ → ③列削除 |
| `RENAME COLUMN` / `RENAME TABLE` | 🔴 | 旧名でアプリがクエリしていたら即障害 | expand-and-contract（新列追加→両方書き込み→読み替え→旧削除） |
| 型変更（`ALTER COLUMN TYPE`） | 🟠 | テーブル全行スキャン・書き換え。互換性のない型変更は失敗 | 新列追加→バックフィル→旧削除 |
| `CREATE INDEX`（CONCURRENTLY なし） | 🟠 | 書き込みロック。大規模テーブルで停止 | `CREATE INDEX CONCURRENTLY` を手動SQLで適用 |
| `CREATE UNIQUE INDEX` | 🟠 | 重複行があると失敗 | 重複データの事前確認・解消 |
| 外部キー追加（`ADD CONSTRAINT FOREIGN KEY`） | 🟠 | 既存データの整合性検査でロック | `NOT VALID` で追加→`VALIDATE CONSTRAINT` で段階検証 |
| `CHECK CONSTRAINT` 追加 | 🟠 | 同上 | 同上 |
| ENUM 値の削除 | 🔴 | 旧値を持つ行があると失敗 | 使用箇所を消し移行してから削除 |
| ENUM 値の追加 | 🟢 | PG12+では即時 | - |
| 新規テーブル作成 | 🟢 | 影響なし | - |
| 列追加（NULL許容、DEFAULTなし） | 🟢 | metadata-only | - |

### 3. 生成SQLの解析

`prisma/migrations/<dir>/migration.sql` を読み、上記パターンに該当する箇所を抽出。

**Prisma特有の注意**:
- Prismaは `RENAME` を扱えず、`DROP + CREATE` に展開することがある → **データ消失リスク**。schema.prisma で列名を変えた場合は要確認。
- `@db.VarChar(N)` のN変更は型変更扱い
- `@@map` / `@map` でテーブル/列名をマップしている場合、Prisma側変更だけでマイグレーション不要なケースあり

### 4. テーブル規模の確認

ユーザーに以下を質問（不明な場合は概算でOK）:

| 質問 | 用途 |
|------|------|
| 影響テーブルの行数（おおよそ） | ロック影響時間の見積もり |
| 1日のwrite QPS | ロック中のリクエスト失敗影響 |
| 想定ダウンタイム許容時間 | 段階適用の必要性判断 |

行数の目安:
- ~10K行: 多くの操作が瞬時
- 10K~1M行: ロック時間に注意
- 1M行以上: 段階適用ほぼ必須

### 5. 安全な代替手順の提示

#### 5-1. NOT NULL列の追加

❌ 危険:
```sql
ALTER TABLE "Post" ADD COLUMN "status" TEXT NOT NULL;
```

✅ 安全（3段階デプロイ）:
```sql
-- Step 1（PR1）: NULL許容で追加
ALTER TABLE "Post" ADD COLUMN "status" TEXT;

-- Step 2（PR2）: バックフィル（小バッチで）
UPDATE "Post" SET "status" = 'draft' WHERE "status" IS NULL;
-- アプリ側で書き込み時に必ず status を入れるように修正・デプロイ

-- Step 3（PR3）: NOT NULL 付与
ALTER TABLE "Post" ALTER COLUMN "status" SET NOT NULL;
```

#### 5-2. 列の削除

❌ 危険:
```sql
ALTER TABLE "Post" DROP COLUMN "old_field";
```

✅ 安全（2段階デプロイ）:
```
Step 1: アプリコードから "old_field" の参照を全削除 → デプロイ
Step 2: 本番で参照ゼロを確認後、DROP COLUMN を含むマイグレーションを適用
```

#### 5-3. INDEX追加（大規模テーブル）

Prisma生成SQLは `CREATE INDEX` のみだが、大規模テーブルでは手動で `CONCURRENTLY` を使う:

```sql
-- migration.sql を編集（Prismaが嫌がるため、手動マイグレーションとして別管理）
CREATE INDEX CONCURRENTLY "Post_status_idx" ON "Post"("status");
```

または `prisma migrate diff` で生成して、別の手動SQLファイルとして適用。

#### 5-4. 外部キー追加

```sql
-- 1段目: NOT VALIDで即時追加（既存行の検査をスキップ）
ALTER TABLE "Post" ADD CONSTRAINT "Post_author_fk"
  FOREIGN KEY ("authorId") REFERENCES "User"("id") NOT VALID;

-- 2段目: 別マイグレーションで検証
ALTER TABLE "Post" VALIDATE CONSTRAINT "Post_author_fk";
```

#### 5-5. 列リネーム

Prismaで列名を変えると `DROP + ADD` になりがち。expand-and-contractパターン:

```
Step 1: 新列を追加（schema.prismaに新名追加、旧名残す）
Step 2: アプリで両方書き込み・新名から読む
Step 3: バックフィル
Step 4: 旧名を削除
```

### 6. レポート

```markdown
## マイグレーション安全性レポート

### 概要
- マイグレーション: `<migration_dir>`
- 影響テーブル: <テーブル名>
- 想定行数: ~N
- 総合リスク: 🔴 / 🟠 / 🟡 / 🟢

### 検出された変更
| 操作 | 対象 | リスク | 詳細 |
|------|------|------|------|
| ADD COLUMN NOT NULL | Post.status | 🔴 | DEFAULTなし、既存行ありで失敗 |
| CREATE INDEX | Post_user_idx | 🟠 | 1Mレコードでロック想定 |

### 推奨手順
1. <段階1: 何をするか>
2. <段階2: 何をするか>
3. <段階3: 何をするか>

### 代替SQL案
\`\`\`sql
<安全版SQL>
\`\`\`

### 適用前チェックリスト
- [ ] バックアップ取得済み
- [ ] dev環境で適用済み
- [ ] アプリ側のコード変更がデプロイ済み（旧スキーマでも動く）
- [ ] ロールバック計画あり
- [ ] 本番適用の時間帯（低トラフィック帯を推奨）
```

### 7. ロールバック計画

各マイグレーションごとに **巻き戻し可能か** を判定し、必要なら手動ロールバックSQLを用意:

| 操作 | ロールバック可否 | 注意 |
|------|---------------|------|
| ADD COLUMN | ✅ DROP COLUMN で戻る | データは失われる |
| DROP COLUMN | ❌ 不可 | データ消失。バックアップ必須 |
| 型変更 | △ 可だが情報損失あり | バックアップ必須 |
| INDEX 追加 | ✅ DROP INDEX で戻る | - |
| 外部キー追加 | ✅ DROP CONSTRAINT で戻る | - |

### 8. 完了報告

```markdown
## マイグレーションチェック完了

- **総合リスク**: 🔴 / 🟠 / 🟡 / 🟢
- **検出件数**: N件（🔴 X件 / 🟠 Y件 / 🟡 Z件）
- **適用推奨**: そのまま適用OK / 修正が必要 / 段階適用に分割
- **次のアクション**: <ユーザーへの推奨>
```

## 注意事項

### 絶対にやらないこと
- 🔴リスクのあるマイグレーションを **本番DBに直接適用** しない
- バックアップなしでの破壊的変更
- `prisma migrate reset` を本番に対して実行
- 適用済みマイグレーションファイルの **履歴改変**

### Prisma 特有の落とし穴
- schema.prisma で列名を変更しただけでも、Prismaは `DROP + CREATE` を生成しがち → **データ消失**
- `@default(now())` を後から追加すると、既存行の値は変わらない
- `prisma db push` は本番では使わない（マイグレーション履歴を残さない）
- shadow DB が必要になる環境構成を確認

### Supabase 特有の注意
- RLS（Row Level Security）ポリシーへの影響
- `auth.users` への外部キー参照は cascade を慎重に
- ストレージバケットのファイルとの整合性

### 連携するskill
- `database` — schema設計・マイグレーション作成
- `incident-triage` — 適用後に問題が起きた場合の対応
- `resolve-performance` — INDEX追加でパフォーマンス改善する場合の事前検証
