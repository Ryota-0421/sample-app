---
name: dev-feature-rag
description: OpenAI Embeddings + Supabase pgvectorを使ったRAG（検索拡張生成）機能を実装します。「RAGを実装したい」「セマンティック検索を追加したい」「ベクトル検索を実装したい」「ドキュメント検索を作りたい」「類似検索を実装したい」といったRAG機能開発に最適です。
---

# RAG機能開発スキル

このスキルは、OpenAI Embeddings + Supabase pgvectorを使ったRAG（Retrieval-Augmented Generation）機能を、このテンプレートのアーキテクチャに沿って実装します。

## いつ使用するか

- 「RAGを実装したい」
- 「セマンティック検索を追加したい」
- 「ベクトル検索を実装したい」
- 「ドキュメント検索を作りたい」
- 「類似コンテンツを表示したい」
- 「AI検索機能を追加したい」

## 事前読み込みファイル

- `prisma/schema.prisma`
- `server/router/index.ts`
- `util/env.ts`

## サブエージェント体制

| フェーズ | 担当 | 役割 |
|---------|------|------|
| 設計 | planner | Embedding戦略・チャンク分割設計 |
| 実装 | implementer | Embedding生成・検索API・UI実装 |
| 品質チェック | checker | 型チェック・リンター |

---

## アーキテクチャ

```
[インデックス作成]
コンテンツ作成/更新 → チャンク分割 → OpenAI Embedding API → pgvector保存

[検索]
検索クエリ → Embedding変換 → pgvector類似検索 → 結果返却

[RAG応答]
検索クエリ → 類似ドキュメント取得 → LLMにコンテキスト付き質問 → 応答生成
```

---

## 実装リファレンス

各層の実装コードは `references/` ディレクトリを参照してください。

### Embeddingセットアップ

-> `references/embedding-setup.md`

- 必要なライブラリ（openai）
- 環境変数（`util/env.ts`）
- Embeddingクライアント（`lib/ai/embedding.ts`）
- チャンク分割ユーティリティ（`server/lib/chunker.ts`）
- Prismaモデル + pgvectorテーブル・検索関数のSQL

### 検索実装

-> `references/search-implementation.md`

- Repository層（`server/repository/documentChunk.ts`）
- RAGサービス（`server/service/rag.ts`）
- Router層（`server/router/rag.ts`）
- フロントエンド セマンティック検索UI（`src/components/SemanticSearch.tsx`）
- コンテンツ自動インデックス化トリガー例

---

## 実装チェックリスト

- [ ] OpenAI APIキー取得・環境変数設定
- [ ] Supabase pgvector拡張有効化
- [ ] pgvectorテーブル・関数をSQLで作成
- [ ] `lib/ai/embedding.ts` Embeddingクライアント作成
- [ ] `server/lib/chunker.ts` チャンク分割ユーティリティ作成
- [ ] Prisma DocumentChunkモデル追加・マイグレーション
- [ ] Repository層実装
- [ ] `server/service/rag.ts` RAGサービス作成
- [ ] Router層実装・`index.ts`登録
- [ ] SemanticSearchコンポーネント作成
- [ ] コンテンツ作成時の自動インデックストリガー追加
- [ ] 型チェック・リンター通過
- [ ] 検索精度の確認（threshold調整）
