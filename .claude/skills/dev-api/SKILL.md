---
name: dev-api
description: 要件定義書とDBスキーマからAPI仕様書を作成し、tRPC APIサーバーを実装します。Router・Repository・Service層の実装パターンリファレンスも含みます。「API設計をしたい」「APIを実装したい」「tRPC Routerを作りたい」「Repositoryを実装したい」「procedureの使い方は？」といったAPI開発に最適です。
---

# API設計・開発スキル

このスキルは、要件定義書とDBスキーマからAPI仕様書を作成し、その仕様書に基づいてtRPC APIサーバーを実装します。
Router・Repository層の詳細な実装パターンリファレンスも含みます。

## いつ使用するか

- 「API設計をしたい」「APIの仕様書を書きたい」
- 「APIを実装したい」「tRPC Routerを作りたい」
- 「バックエンドを開発したい」
- 「エンドポイントを洗い出したい」
- 「Repository/Schema/Routerを実装したい」
- 「Repositoryを実装したい」「Prismaでのデータ取得方法は？」
- 「procedureの使い分けは？」「エラーハンドリングは？」→ 詳細は `dev-error-handling` スキル参照
- 「トランザクション対応の実装方法は？」
- 「検索・フィルタリングの実装は？」

## 事前読み込みファイル

実行前に以下のファイルを読み込んでください：
- `docs/requirement/overview.md`
- `docs/requirement/features.md`
- `docs/requirement/screens.md`
- `docs/spec/api/_OVERVIEW_PLAN.md`（存在する場合）
- `prisma/schema.prisma`
- `prisma/generated/client/index.ts`（存在する場合）
- `server/router/index.ts`（存在する場合）

## サブエージェント体制

| フェーズ | 担当エージェント | 役割 |
|---------|---------------|------|
| Phase 1（設計） | planner | API仕様書の作成・設計計画 |
| Phase 2（実装） | implementer | schema/repository/service/router の実装 |
| Phase 2-3（品質チェック） | checker | 型チェック・リンター実行・エラー修正 |
| Phase 2-5（レビュー） | code-reviewer | コーディング規約・セキュリティ・アーキテクチャのレビュー |

## 並列実行ガイドライン

### 並列OK（同一層で独立したモデル）
```
schema(A) + schema(B) → 並列OK
repository(A) + repository(B) → 並列OK（schemaが完了後）
router(A) + router(B) → 並列OK（repositoryが完了後）
checker + code-reviewer → 並列OK（実装完了後）
```

### 逐次必須（層の依存関係）
```
schema → repository → router → index.ts登録
```
上の層が完了してから次の層に進むこと。

## 実行ステップ

---

## Phase 1: API仕様書の作成

> **担当: planner サブエージェント**

### 1-1. 設計計画（分析フェーズ）

要件定義書とDBスキーマを読み込んで、APIサーバーの設計を行う。
設計の全体像と設計計画書を `docs/spec/api/_OVERVIEW_PLAN.md` に作成。

- **既存APIルーターの確認**
- **要件とスキーマのマッピング**
  - 機能一覧の各機能IDと対応するPrismaモデルを確認
  - 画面一覧の各画面で必要なAPIエンドポイントを洗い出し
  - 既存実装と要件のギャップを特定

### 1-2. docs/spec/apiにドキュメントを作成

#### 出力形式

`docs/spec/api/` 配下にmodelごとにファイルを作成：

```md
## ドメインオブジェクトファイル名
説明や用途を書いてください。
### ドメインオブジェクトtRPC関数名: 用途
- 利用画面：〜〜〜
- 認可：全員、自分自身、管理者、ログインユーザー、未ログインユーザー
- ロジック：単純なCRUD以外のトランザクション、判定、計算、変換、ソートなどロジックがあれば記載してください。
- 注意点：注意点があれば書いてください。
```

**重要な設計ルール：**
- 要件を満たせる最小限のAPIのみ作成
- 要件に記載されていないことは作成しない
- ログイン・ログアウト・パスワードリセットなどはSupabase Authを使用（tRPC不要）
- 実装用のチェックリストを必ず含める

### 1-3. 改善点・不明点をユーザーに投げかける

優先度別に整理：
- **極大**: 実装がブロックされる問題
- **大**: 機能が不完全になる問題
- **中**: 仕様の明確化が必要
- **小**: クリーンアップ推奨
- **極小**: 開発用機能

### 1-4. 設計計画完了の確認

ユーザーの承認を得てからPhase 2に進む。

---

## Phase 2: API実装

> **担当: implementer サブエージェント**（品質チェックは checker）

独立しているAPIはサブエージェントで並列に実装してください。独立していないAPIは順次実装してください。

### 2-0. タスク管理の準備

TaskCreateツールでタスクリストを作成し、進捗を管理します。
各フェーズ完了時にTaskUpdateでステータスを更新（pending → in_progress → completed）。

### 2-1. 実装対象の確認と計画書読み込み

#### 実装対象モデルの特定
- ユーザーから指定された場合：そのモデルを実装
- 指定がない場合：`docs/spec/api/_OVERVIEW_PLAN.md`を参照し、次に実装すべきPhaseとモデルを提案

#### 現在のフェーズ確認
- **Phase 0**: スキーマ修正（最優先）
- **Phase 1**: 既存API修正・拡張
- **Phase 2**: 新規API実装

### 2-2. Phase別実装フロー

#### Phase 0: スキーマ修正

Prismaスキーマに変更が必要な場合、最優先で実施する。

**手順：**
1. `prisma/schema.prisma` を修正（モデル追加・フィールド変更）
2. マイグレーション実行: `bun run db:migrate`
3. クライアント生成: `bun run db:generate`
4. `prisma/seed.ts` を更新（新モデルのテストデータ追加）
5. シード実行: `bun run db:seed`

#### Phase 1 & 2: API実装

**実装順序（層の依存関係に従う）：**

```
1. Schema層 → 2. Repository層 → 3. Service層（必要時） → 4. Router層 → 5. Router統合
```

詳細なコード例は `references/crud-patterns.md` を参照。

---

### 2-3. 品質チェック

> **担当: checker サブエージェント**

- 型チェック: `bun run typecheck`
- Biomeチェック: `bun run lint:check` / `bun run lint:fix`
- エラーがある場合はすべて解消する
- ユニットテスト（複雑なロジックがある場合）
- API動作確認（tRPC Panel: `http://localhost:3000/api/trpc/panel`）

### 2-4. 仕様チェック
仕様書との照合、チェックリスト確認

### 2-5. コードレビューと修正

> **担当: code-reviewer サブエージェント**

レビュー観点は `references/review-checklist.md` を参照。

### 2-6. 完了確認
### 2-7. 次の実装対象の提案

---

## Phase 3: 未実装部分の洗い出し（重要）

### 3-1. 未実装の洗い出し

実装完了後、以下を確認する：
- 簡易実装が不十分なAPI（ハードコードされたロジック、未対応のバリデーション等）
- 簡易実装しなかった複雑なAPI（トランザクション、外部API連携等）

### 3-2. 未実装部分のタスク化

`docs/task.md` にメモもしくはIssue化して残す。

### 3-3. APIモックの作成

画面実装のため一旦、リクエストschemaとレスポンスハードコードを行う。

```markdown
claude
> docs/task.mdの未実装APIについて、APIモックを作ってください。
```
