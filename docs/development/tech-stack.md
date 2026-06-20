# 技術スタック

このドキュメントでは、プロジェクトで使用している技術とその選定理由、ルールについて説明します。

**最終更新日**: 2025-12-12

## 目次

- [使用ライブラリ](#使用ライブラリ)
- [型定義とスキーマ定義のルール](#型定義とスキーマ定義のルール)
- [VS Code 拡張機能](#vs-code-拡張機能)
- [Project Rules の活用](#project-rulesの活用)

## 使用ライブラリ

### 開発環境・ツール

- [VS Code](https://code.visualstudio.com/): エディタ
- [Bun](https://bun.sh/): ランタイム・プロジェクト管理・テストツール
- [Docker](https://www.docker.com/): コンテナ
- [Biome](https://biomejs.dev/ja/): フォーマット・Lint
- [simple-git-hooks](https://github.com/toplenboren/simple-git-hooks): git フック。Commit Push 時に Lint・Format・テスト実行

### フロントエンド

- [TypeScript](https://www.typescriptlang.org/): 型付け
- [React](https://ja.reactjs.org/): フロントエンドライブラリ
- [Next.js](https://nextjs.org/): React フレームワーク
- [mantine](https://ui.mantine.dev/): UI ライブラリ
  - [UI 集](https://ui.mantine.dev/)
- [react-hook-form](https://react-hook-form.com/get-started#Quickstart): フォーム
- [dayjs](https://zenn.dev/akkie1030/articles/javascript-dayjs): 日時操作

### バックエンド・API

- [tRPC](https://trpc.io/): API クライアント・サーバー
- [trpc & React Query](https://trpc.io/docs/client/react): API クライアント
- [Zod](https://zenn.dev/fumito0808/articles/29ad3c1b51f8fe): バリデーション

### データベース

- [Prisma](https://www.prisma.io/): ORM
- [PostgreSQL](https://www.postgresql.org/): データベース

### 認証・ストレージ

- [Supabase Auth](https://supabase.com/docs/guides/auth): 認証

### メール送信

- [Resend](https://resend.com): メール送信API
- [React Email](https://react.email): メールテンプレート（オプション）

詳細は [メール送信ガイド](./email-guide.md) を参照。

### ホスティング・CI/CD

- [Vercel](https://vercel.com/): ホスティング
- [GitHub Actions](https://docs.github.com/ja/actions): CI/CD

### 型安全・開発支援

- [nextjs-routes](https://github.com/tatethurston/nextjs-routes): Next.js のルーティング型安全
- dotenv: 環境変数

## 型定義とスキーマ定義のルール

プロジェクト内での型定義とスキーマ定義に関する統一ルールを以下に示します。これにより、フロントエンドとバックエンド間での一貫性を保ち、メンテナンス性を向上させます。

### 型定義のルール

#### ディレクトリ構成

- 型定義は `/types` ディレクトリ内に配置します
- ドメインごとにサブディレクトリを作成し、関連する型を整理します
- `index.ts` に集約し、`~types` で呼び出せるように設定してください

#### 命名規則

- 型名は `PascalCase` を使用します
- 意味のある具体的な名前を付け、`User`, `Product`, `Order` などとします

### スキーマ定義のルール

#### 使用ライブラリ

バリデーションスキーマは `Zod` を使用します。

#### ディレクトリ構成

- スキーマ定義は `/schema` に配置し、フロントエンドとバックエンドで共有します

#### 命名規則

- スキーマ名は `<Entity>Schema` とし、例えば `UserSchema`, `ProductSchema` とします

#### 型の推論

- `Zod` の `infer` を使用して TypeScript 型を生成し、型とスキーマの整合性を保ちます

#### 共有

- フロントエンドではフォームバリデーションに、バックエンドでは API リクエストのバリデーションに同一スキーマを使用します

#### 拡張性

- 必要に応じて、スキーマにカスタムバリデーションやトランスフォーメーションを追加します

### ベストプラクティス

#### 一貫性の維持

- 型定義とスキーマ定義は常に最新の状態に保ち、変更があった際はフロントエンドとバックエンド双方に反映させます

#### コミット前の確認

- 型やスキーマを変更する際は、関連する部分が正しく動作するか必ずテストを実施してください

#### ドキュメントの更新

- 新しい型やスキーマを追加した際は、README や関連ドキュメントも更新し、チーム全体で共有します

## VS Code 拡張機能

開発を効率化するために、以下の VS Code 拡張機能を推奨します。

### コード品質

- **Biome**: フォーマット・Lint
- **Code Spell Checker**: スペルチェック
- **Todo Tree**: TODO コメントを表示（`// TODO: explain` で表示）

### Git 関連

- **GitLens**: Git の情報表示

### シンタックスハイライト

- **DotENV**: `.env` ファイルのシンタックスハイライト
- **prisma**: `prisma.schema` のシンタックスハイライト
- **Docker**: Dockerfile のシンタックスハイライトと補完。Docker パネル追加
- **GitHub Actions**: GitHub Actions のシンタックスハイライト

### 編集支援

- **Auto Rename Tag**: 閉じタグを変更すると開始タグも変更される
- **Change Case**: キャメルケース、スネークケース、パスカルケースなどの変換
  - `Cmd + Shift + P` でコマンドパレットから `Change Case` と打って変換
- **color-highlight**: カラーコードをプレビュー

### AI 支援

- **GitHub Copilot**: AI コード補完

## Project Rules の活用

### 自由なカスタマイズの許容

使用していく中で、開発チームや個々のプロジェクトの状況に合わせて、独自にルールをカスタマイズして構いません。ただし、カスタマイズ内容はできるだけチーム全体で共有し、一貫性のある運用を心がけましょう。

### 改善提案の共有

使っていくうちに「もっとこうしたほうがいい」といった提案や改善点が出てきた場合は、積極的に共有してください。提案はルールのアップデートに反映し、プロジェクト全体の品質向上を目指します。

### 参考サイト

Project Rules に関する参考情報として、以下のサイトもご参照ください。

- [Zenn: 記事](https://zenn.dev/globis/articles/cursor-project-rules)
- [Qiita: 記事](https://qiita.com/tichise/items/6c4d8fc91b57d5f47359)

## 関連ドキュメント

- [アーキテクチャ](./architecture.md) - プロジェクトの構造
- [tRPC ガイド](./trpc-guide.md) - tRPC の実装パターン
- [認証ガイド](./auth-guide.md) - 認証・認可の実装
