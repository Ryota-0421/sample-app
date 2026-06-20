---
name: dev-feature-ai-chat
description: OpenAI APIを使ったAIチャット機能をストリーミング応答で実装します。「AIチャットを実装したい」「OpenAI APIを組み込みたい」「ストリーミング応答を実装したい」「LLM機能を追加したい」「チャットボットを作りたい」といったAI機能開発に最適です。
---

# AIチャット機能開発スキル

このスキルは、OpenAI APIを使ったAIチャット機能を、ストリーミング応答対応でこのテンプレートのアーキテクチャに沿って実装します。

## いつ使用するか

- 「AIチャットを実装したい」
- 「OpenAI APIを組み込みたい」
- 「ストリーミング応答を実装したい」
- 「LLM機能を追加したい」
- 「チャットボットを作りたい」
- 「AI要約機能を追加したい」

## 事前読み込みファイル

- `prisma/schema.prisma`
- `server/router/index.ts`
- `util/env.ts`

## サブエージェント体制

| フェーズ | 担当 | 役割 |
|---------|------|------|
| 設計 | planner | チャットアーキテクチャ設計 |
| 実装 | implementer | API・ストリーミング・UI実装 |
| 品質チェック | checker | 型チェック・リンター |

---

## アーキテクチャ

```
[チャットUI] → [Next.js Route Handler (SSE)] → [OpenAI API]
     ↑                    ↓
  ストリーム表示      [tRPC Router] → [DB保存]
```

**ポイント**: tRPCはストリーミングに不向きなため、SSE部分はNext.js Route Handlerを使用し、メッセージ永続化はtRPC経由で行う。

### 方式選択

| 方式 | 用途 | 実装 |
|------|------|------|
| SSE (Server-Sent Events) | リアルタイムストリーミング | Route Handler |
| 非ストリーミング | 短い応答（要約等） | tRPC mutation |

---

## リファレンスコード

各層の実装パターンは `references/streaming-patterns.md` を参照してください。以下のセクションが含まれています:

- **必要なライブラリ** - openai のインストール
- **環境変数** - `util/env.ts` への OPENAI_API_KEY 追加
- **AIクライアント設定** - `lib/ai/client.ts` の初期化・システムプロンプト定義
- **ストリーミング Route Handler** - `src/app/api/chat/route.ts` のSSEエンドポイント
- **非ストリーミング tRPC** - `server/router/ai.ts` の要約等mutation
- **Schema層** - `schema/chatMessage.ts` のバリデーション・型定義
- **Repository層** - `server/repository/chatConversation.ts` のDB操作
- **フロントエンド - チャットUI** - `src/app/chat/ChatInterface.tsx` コンポーネント
- **Prismaモデル例** - ChatConversation / ChatMessage モデル定義
- **Native対応** - React Native での SSE 処理パターン

---

## 実装チェックリスト

- [ ] 環境変数設定（OPENAI_API_KEY）
- [ ] `lib/ai/client.ts` AIクライアント作成
- [ ] Prisma ChatConversation/ChatMessageモデル追加・マイグレーション
- [ ] `src/app/api/chat/route.ts` SSEエンドポイント作成
- [ ] Schema層実装
- [ ] Repository層実装
- [ ] Router層実装（メッセージ永続化用）・`index.ts`登録
- [ ] ChatInterfaceコンポーネント作成
- [ ] チャット一覧ページ作成
- [ ] 型チェック・リンター通過
- [ ] ストリーミング応答の動作確認
- [ ] エラーハンドリング確認（APIキー未設定、レート制限等）
