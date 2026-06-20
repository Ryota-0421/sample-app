# プロジェクト概要（1枚で伝わる要約）

## 0. 一行要約
本プロダクトは、Next.js 15とExpo 52を使用したフルスタックテンプレートであり、認証・投稿管理・著者ランキング・位置情報トラッキングなどの基盤機能を備えたWebアプリケーションとモバイルアプリの迅速な開発を支援する。

## 1. 目的 / 解決したい課題
- **目的**: Next.js 15とExpo 52による最新のWebアプリケーション・ネイティブアプリの迅速な開発を支援
- **解決したい課題**:
  - 新規プロジェクト立ち上げ時の初期設定にかかる工数削減
  - 認証・DB・型安全なAPIなどの基盤機能の再実装コスト削減
  - Web/Native両対応時の共通基盤の構築
  - ブログ/投稿プラットフォームの素早い構築

## 2. 対象ユーザー / ペルソナ
- **主利用者**: エンドユーザー（サービス利用者）
- **権限ロール**:
  - **未ログインユーザー**: 公開ページの閲覧のみ（投稿フィード、投稿詳細、タグ一覧、著者ランキング）
  - **一般ユーザー**: 認証後の個人データ管理（投稿作成・編集・削除、プロフィール管理、位置情報トラッキング）
  - **管理者**: システム全体の管理機能へのアクセス（ユーザー管理、タグ管理、全投稿管理）

## 3. 中核ユースケース（3–5個）
1. **ユーザー認証と権限管理**（サインアップ・サインイン・パスワードリセット・ログアウト）
   - Supabase Authによる認証。SessionCookieベースの認証実装
   - ロール管理（USER/ADMIN）とSupabaseメタデータの同期
2. **ユーザープロファイル管理**（マイページ・プロフィール編集・メールアドレス変更・パスワード変更・アカウント削除）
   - 名前、アバター、ウェブサイトの編集
   - Zod + React Hook Formによるリアルタイムバリデーション
3. **投稿管理**（投稿の作成・編集・削除・公開/非公開切り替え）
   - タイトル（100字）、内容（10000字）の投稿作成
   - タグ付与機能（複数タグ対応）
   - 公開投稿フィード表示（ページネーション、検索、著者フィルター）
   - 自分の投稿一覧（公開・下書き切り替え、検索・ソート・フィルター）
4. **著者ランキング**（スコア計算・レベル・バッジ・専門分野判定）
   - 投稿数、タグ使用数、最近の活動からスコアを算出
   - レベル（1-10）とバッジ機能
   - ソート: スコア、投稿数、最近の活動、エンゲージメント
5. **位置情報トラッキング（Native）**（位置保存・履歴表示・地図表示）
   - GPS位置情報のリアルタイム保存（緯度、経度、高度、精度、速度、方位）
   - バッチ保存機能（オフライン時の履歴を一括保存）
   - 設定管理（有効/無効、精度、更新間隔、距離フィルター）
   - React Native Mapsによる地図表示

## 4. スコープ / 非スコープ
### スコープ
- **認証システム**（Supabase Auth、SessionCookie、ロール管理）
- **CRUD操作の基本実装**（投稿、タグ、ユーザー）
- **型安全なAPI**（tRPC v11、Zod、Prisma）
- **レスポンシブUI**（Mantine/Tamagui）
- **データベース管理**（Prisma + PostgreSQL）
- **投稿管理機能**（作成、編集、削除、公開/非公開、タグ付与、検索）
- **著者ランキング機能**（スコア計算、レベル・バッジ、専門分野判定）
- **位置情報トラッキング**（Native、GPS、地図表示、履歴管理）
- **リアルタイム機能**（Supabase Realtime、チャット - 開発機能）
- **画像アップロード**（Supabase Storage、Vercel Blob - 開発機能）
- **メール送信**（Resend - 開発機能）
- **管理者機能**（ユーザー管理、タグ管理、全投稿管理）
- **メンテナンスモード**（Vercel Edge Config）

### 非スコープ
- 決済システム
- 外部API連携（認証・ストレージ・メール以外）
- プッシュ通知（設定画面のみ実装、実際の通知送信は未実装）
- 多言語対応
- コメント機能（投稿へのコメント）
- いいね機能（投稿へのいいね）
- フォロー機能（ユーザー間のフォロー）

## 5. 成功指標（KPI）
- **レスポンス時間**: P95 **2秒以内**
- **エラー率**: **0.1%未満**
- **初期ロード時間**: **3秒以内**
- **Lighthouse スコア**: **90以上**（Performance）
- **型安全性**: any型使用率0%、TypeScript strict mode有効
- **コードカバレッジ**: 単体テスト80%以上（目標）

## 6. 外部依存（SaaS / API / データ）
- **Supabase**:
  - 認証（Auth）
  - データベース（PostgreSQL）
  - ストレージ（Storage - 画像アップロード）
  - リアルタイム同期（Realtime - 開発機能）
- **Vercel**:
  - Webアプリケーションホスティング
  - Edge Functions
  - Edge Config（メンテナンスモード制御）
  - Vercel Blob（画像ストレージ - 開発機能）
- **EAS（Expo）**: ネイティブアプリのビルド・配信
- **GitHub Actions**: CI/CD パイプライン（型チェック、Biome、テスト、ビルド）
- **Resend**: メール送信（開発機能）
- **データ保持**: ユーザーデータはSupabase PostgreSQLに保存（PII含む）

## 7. 主要制約（要約）
### 技術制約
- **TypeScript必須**: any型禁止、interface禁止、enum禁止、type使用
- **Next.js 15 App Router**: Pages Router使用禁止
- **Expo 52 (React Native)**: Native アプリ開発
- **Bun ランタイム**: パッケージマネージャーとランタイム
- **Prisma ORM**: データベース操作（include禁止、select使用）
- **tRPC v11**: 型安全なAPI（publicProcedure、userProcedure、adminProcedure）
- **Zod**: バリデーション（スキーマ定義を共有）
- **Biome**: フォーマット・Lint（2スペース、シングルクォート、セミコロンなし、80文字）

### 運用制約
- 24/7稼働想定
- メンテナンスモード機能あり（Vercel Edge Config）
- SessionCookie認証（httpOnly、Secure）
- ログアウト時にページリロードして Cookie 更新

### 法務/セキュリティ
- **Cookie認証**: httpOnly、Secure、SameSite
- **環境変数**: 秘匿情報管理（.env、Vercel Environment Variables）
- **CORS設定**: 不正アクセス防止
- **CSRF保護**: SessionCookie認証で実装
- **レート制限**: IP単位で制限

### 性能
- **SSR/SSG最適化**: Next.js最適化
- **Turbopack対応**: bun dev:turbo
- **UTC timestamps**: DB保存はUTC、フロントはJST変換（dayjs）

## 8. リリース計画 / ロードマップ（MVP→v1）
### MVP（現状）
- 基本的な認証機能（サインアップ、サインイン、ログアウト、パスワードリセット）
- ユーザー管理機能（プロフィール編集、メールアドレス変更、パスワード変更、アカウント削除）
- 投稿管理機能（作成、編集、削除、公開/非公開切り替え、タグ付与）
- タグ管理機能（タグ一覧、作成、編集、削除 - 管理者のみ）
- 著者ランキング機能（スコア計算、レベル・バッジ、専門分野判定）
- 位置情報トラッキング（Native、GPS、地図表示、履歴管理）
- 管理者機能（ユーザー管理、タグ管理、全投稿管理）
- メンテナンスモード

### v1（将来）
- コメント機能（投稿へのコメント）
- いいね機能（投稿へのいいね）
- フォロー機能（ユーザー間のフォロー）
- 通知機能（プッシュ通知、メール通知）
- 検索機能の強化（全文検索、ファセット検索）
- Analytics統合（Google Analytics、Vercel Analytics）

### 将来（v2以降）
- 多言語対応（i18n）
- 決済機能統合（Stripe）
- 外部API連携（SNSシェア、OGP対応）
- PWA対応（Service Worker、オフライン対応）

## 9. リスクと対応
| リスク | 対応 |
|---|---|
| **Supabaseの障害** | エラーハンドリング強化、フォールバック画面、ステータスページ確認 |
| **大量アクセス** | Vercelのスケーリング、レート制限実装、CDN活用 |
| **セキュリティ脆弱性** | 定期的な依存関係更新（Dependabot）、セキュリティ監査、CSRF保護、レート制限 |
| **位置情報プライバシー** | ユーザーごとの追跡設定、位置データの暗号化、30日以上古いデータの自動削除（バッチ処理 - 未実装） |
| **型安全性の低下** | any型禁止、TypeScript strict mode、pre-commit hooks（型チェック、Biome） |
| **パフォーマンス低下** | SSR/SSG最適化、Turbopack、Lighthouse CI、bundle size監視 |

## 10. 技術スタック詳細

### フロントエンド
- **Web**: Next.js 15 (App Router)、Mantine UI、React Hook Form、Zod
- **Native**: Expo 52 (React Native)、Tamagui UI、React Native Maps、Expo Location

### バックエンド
- **API**: tRPC v11（型安全なAPI）
- **認証**: Supabase Auth（SessionCookie）
- **DB**: PostgreSQL（Supabase）、Prisma ORM
- **ストレージ**: Supabase Storage、Vercel Blob
- **リアルタイム**: Supabase Realtime
- **メール**: Resend

### 開発ツール
- **ランタイム**: Bun
- **フォーマット/Lint**: Biome（ESLint + Prettier代替）
- **Git Hooks**: simple-git-hooks（pre-commit: typecheck + lint）
- **CI/CD**: GitHub Actions
- **デプロイ**: Vercel（Web）、EAS（Native）

### 状態管理
- **サーバー状態**: React Query（tRPC経由）
- **クライアント状態**: Zustand

### 日時操作
- **ライブラリ**: dayjs
- **DB保存**: UTC
- **フロント表示**: JST変換

## 11. データベース構造

### テーブル一覧
- **User**: ユーザー（id, email, name, role, avatar, web, createdAt, updatedAt）
- **Post**: 投稿（id, title, content, published, authorId, createdAt, updatedAt）
- **Tag**: タグ（id, name, slug, color, createdAt, updatedAt）
- **PostTag**: 投稿とタグの中間テーブル（id, postId, tagId, createdAt）
- **Location**: 位置情報（id, userId, latitude, longitude, altitude, accuracy, speed, heading, timestamp, createdAt）
- **LocationSettings**: 位置設定（id, userId, isEnabled, accuracy, updateInterval, distanceFilter, createdAt, updatedAt）
- **Realtime**: リアルタイムテスト（id, string, number, boolean, createdAt, updatedAt）
- **ChatMessage**: チャットメッセージ（id, userName, message, createdAt）

### インデックス戦略
- **User**: email, role, createdAt, updatedAt
- **Post**: createdAt, published, authorId, title, (published, createdAt), (authorId, createdAt)
- **Tag**: slug, name, createdAt
- **PostTag**: postId, tagId, (postId, tagId) UNIQUE
- **Location**: userId, timestamp, (userId, timestamp)
- **LocationSettings**: userId UNIQUE

## 12. 変更履歴（最新3件・手動）
- 2026-01-20: 実装内容を反映して詳細化（51機能を整理、技術スタック更新、データベース構造追加）
- 2025-08-10: テンプレート情報を基に詳細化
- 2025-08-10: 初版作成
