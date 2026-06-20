# Skills Architecture

## Skill Map

```
                        ┌─────────────────────────────────┐
                        │      Development Workflow        │
                        │                                  │
                        │  customer-feature-request        │
                        │  (要望調査→見積→Issue→実装)       │
                        └──────────┬──────────────────────┘
                                   │
              ┌────────────────────┼────────────────────┐
              ▼                    ▼                    ▼
     ┌─────────────┐    ┌─────────────┐    ┌──────────────┐
     │   Design     │    │   Backend   │    │  Frontend    │
     │              │    │             │    │              │
     │ design-      │    │ database    │    │ dev-page     │
     │  improve     │    │ dev-api ◄───┼──► │ dev-native   │
     └──────┬──────┘    │ dev-auth    │    └──────────────┘
            │           └──────┬──────┘
            │                  │
            │    ┌─────────────┼─────────────┐
            │    ▼             ▼             ▼
            │  ┌───────────────────────────────────────┐
            │  │        Feature Skills (dev-feature-*)  │
            │  │                                        │
            │  │ search   image    email    csv    pdf  │
            │  │ chat     realtime notification batch   │
            │  │ ai-chat  rag      chart   scraping     │
            │  └───────────────────────────────────────┘
            │
            ▼
     ┌─────────────────┐
     │ Design Tools     │
     │                  │
     │ pen-reverse-     │
     │  design          │
     │ pen-implement-   │
     │  design          │
     │ figma-mcp-*      │
     │ animation-       │
     │  enhance         │
     └─────────────────┘
```

## Skill Categories

### Core Development (設計→実装)

| Skill | Purpose | Trigger |
|-------|---------|---------|
| **database** | Prisma schema, migration, seed, Zod | 「DBスキーマ」「テーブル設計」 |
| **dev-api** | API spec + tRPC implementation (Schema→Repo→Router) | 「API設計」「APIを実装」 |
| **dev-auth** | Auth/authz patterns (procedure selection, ownership check) | 「認証機能」「procedureの使い分け」 |
| **dev-error-handling** | Error class hierarchy + Prisma error conversion + frontend toast | 「エラーハンドリング」「エラー処理」 |
| **dev-page** | Next.js frontend pages + forms | 「ページを実装」「フォームを実装」 |
| **dev-native** | React Native (Expo) frontend | 「ネイティブアプリ」「モバイル」 |

### Feature Skills (機能別リファレンス)

dev-api implementation references these as needed.

| Skill | Technology | Trigger |
|-------|-----------|---------|
| **dev-feature-search** | PostgreSQL fulltext + filter + pagination | 「検索機能」「フィルタリング」 |
| **dev-feature-image** | Supabase Storage | 「画像アップロード」 |
| **dev-feature-email** | Resend | 「メール送信」 |
| **dev-feature-csv** | CSV/Excel import/export | 「CSVエクスポート」 |
| **dev-feature-pdf** | PDF generation | 「PDF生成」「帳票」 |
| **dev-feature-realtime** | Ably realtime sync + chat | 「リアルタイム更新」「チャット」「DM」 |
| **dev-feature-notification** | Expo Push Notifications | 「通知機能」「プッシュ通知」 |
| **dev-feature-batch** | Vercel Cron | 「バッチ処理」「定期実行」 |
| **dev-feature-ai-chat** | OpenAI API streaming | 「AIチャット」「ストリーミング」 |
| **dev-feature-rag** | OpenAI Embeddings + pgvector | 「RAG」「セマンティック検索」 |
| **dev-feature-chart** | Recharts | 「グラフ」「ダッシュボード」 |
| **dev-feature-scraping** | Playwright + Cheerio (Railway deploy) | 「スクレイピング」「クローラー」 |

### Design & UI

| Skill | Purpose | Trigger |
|-------|---------|---------|
| **design-improve** | UI analysis + score-based improvement | 「デザインを改善」「UIを見直し」 |
| **animation-enhance** | Motion (framer-motion) animations | 「アニメーション」「動きを追加」 |
| **pen-reverse-design** | Code → .pen file reverse design | 「リバースデザイン」 |
| **pen-implement-design** | .pen file → frontend code | 「.penから実装」 |
| **figma-mcp-generate-project-rules** | Figma integration rules | 「Figmaルールを生成」 |
| **figma-mcp-implement-design-link** | Figma link → code | 「Figmaデザインを実装」 |

### Quality & Review

| Skill | Purpose | Trigger |
|-------|---------|---------|
| **review-code** | Coding rule-based code review | 「コードレビュー」 |
| **check-auth** | Auth spec vs code diff detection | 「認可をチェック」 |
| **check-security** | Server/frontend/cache security audit | 「セキュリティチェック」 |
| **check-spec-compliance** | Spec compliance verification | 「仕様をチェック」 |
| **resolve-performance** | Bottleneck analysis + index optimization | 「パフォーマンスを改善」 |
| **cleanup-unused** | Dead code detection + removal | 「未使用コードを削除」 |
| **test-e2e** | E2E test (display/function/auth/acceptance) | 「E2Eテスト」 |

### Git & GitHub

| Skill | Purpose | Trigger |
|-------|---------|---------|
| **commit-in-japanese** | Japanese commit messages | 「コミットして」 |
| **github-pr** | Auto-generate PR with Mermaid + code annotations | 「PRを作成」 |
| **github-release-pr** | Release PR with customer-facing notes | 「リリースPR」「リリースしたい」 |
| **github-issue** | Bug/feature/implementation issue creation | 「Issueを作りたい」 |

### Other

| Skill | Purpose | Trigger |
|-------|---------|---------|
| **architecture-guide** | Project architecture explanation | 「アーキテクチャは？」 |
| **customer-feature-request** | Customer request → estimate → issue → implementation | 顧客からの追加要望 |
| **infra-estimate** | 3 パターンインフラ構成・月額見積もり書（AWS 最小／AWS 万全／Vercel+Supabase+Resend） | 「インフラ見積もりを作りたい」「3パターン比較したい」 |

## Dependency Flow

```
database ──► dev-api ──► dev-page
                │
                ├── dev-auth (auth patterns)
                ├── dev-error-handling (error classes & patterns)
                │
                └── dev-feature-* (as needed)
                      │
                      ▼
                  dev-feature-batch (if scheduled)
```

### Typical Development Sequence

```
1. database        → Schema design, migration, seed
2. dev-api         → API spec + implementation
   ├── dev-auth    → Auth/authz for each endpoint
   ├── dev-error-handling → Error handling patterns
   └── dev-feature-*  → When specific feature is needed
3. dev-page        → Frontend pages
4. review-code     → Code review
5. check-*         → Quality checks
6. commit-in-japanese → Commit
7. github-pr       → Create PR
```
