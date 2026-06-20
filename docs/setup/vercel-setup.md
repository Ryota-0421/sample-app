# Vercel セットアップ

このドキュメントでは、Vercel へのプロジェクトセットアップとデプロイ方法について説明します。

**最終更新日**: 2025-12-12

## 目次

- [Vercel へのデプロイ](#vercelへのデプロイ)
- [プロジェクト作成](#プロジェクト作成)
- [Postgres データベース作成](#postgresデータベース作成)

## Vercel へのデプロイ

### デプロイコマンド

```bash
# 開発環境へのデプロイ
bun dev-deploy

# 本番環境へのデプロイ
bun prod-deploy
```

これらのコマンドは `package.json` の `scripts` セクションに定義されています。

## プロジェクト作成

### 初回セットアップ手順

1. **Vercel にログイン**
   - https://vercel.com にアクセスしてログイン

2. **プロジェクト作成**
   - if-tech-customer にてプロジェクト作成
   - リポジトリを選択

3. **基本設定**
   - プロジェクト名を入力
   - フレームワーク: Next.js（自動検出）
   - ルートディレクトリ: デフォルト（`./`）

4. **環境変数の設定**
   - `Vercel` > `Settings` > `Environment Variables` にて `.env` の内容をコピー
   - 環境ごと（Production, Preview, Development）に適切に設定

5. **GitHub 連携設定**
   - `Vercel` > `Settings` > `Git` にて GitHub 連携
   - リポジトリを選択
   - ブランチ設定:
     - **Production Branch**: `release`
     - **Development Branch**: `main`

6. **Function Region の設定**
   - `Vercel` > `Settings` > `Functions` > `Function Region` にて Tokyo, Japan (Northeast) - hnd1 に設定

7. **初回デプロイテスト**
   - ローカルで試しにデプロイ

```bash
bun run dev-deploy
```

### 環境変数の設定項目

Vercel の環境変数に設定する主な項目：

- **データベース関連**
  - `DATABASE_URL`: Prisma データベース接続 URL
  - `DIRECT_URL`: Prisma Direct 接続 URL

- **認証関連**
  - `NEXT_PUBLIC_SUPABASE_URL`: Supabase プロジェクト URL
  - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY`: Supabase 公開キー
  - `SUPABASE_SECRET_KEY`: Supabase シークレットキー

- **CORS 設定**
  - `CORS_PROD_URL`: 本番環境 URL
  - `CORS_PREV_URL`: プレビュー環境 URL
  - `CORS_DEV_URL`: 開発環境 URL

- **その他**
  - `EDGE_CONFIG`: Vercel EdgeConfig 接続文字列
  - `NODE_ENV`: 環境（production, development）

## Postgres データベース作成

Vercel Postgres を使用してデータベースを作成します。

### データベース作成手順

1. **Storage へ移動**
   - Vercel のプロジェクトページに移動: https://vercel.com/if-tech-customer
   - 該当プロジェクト > Storage を選択

2. **データベース作成**
   - 「Create Database」からデータベース作成
   - データベースタイプ: Postgres を選択

3. **リージョン選択**
   - シンガポールを選択（現状日本リージョンはない）
   - リージョン: Singapore (Southeast Asia) - sin1

4. **データベース名設定**
   - プロジェクト名に合わせたデータベース名を入力
   - 例: `template-nextjs-db`

5. **作成完了**
   - 作成が完了するとプロジェクトの Environment Variables に環境変数が自動で設定される
   - 以下の環境変数が追加される:
     - `POSTGRES_URL`
     - `POSTGRES_PRISMA_URL`
     - `POSTGRES_URL_NON_POOLING`
     - その他 Postgres 関連の環境変数

### Prisma との連携

Vercel Postgres を Prisma で使用する場合：

1. **環境変数のマッピング**
   - `DATABASE_URL`: `POSTGRES_PRISMA_URL` の値を使用
   - `DIRECT_URL`: `POSTGRES_URL_NON_POOLING` の値を使用

2. **ローカル環境への反映**
   - Vercel の環境変数をローカルの `.env` ファイルにコピー

3. **マイグレーション実行**
   - ローカルでマイグレーションを実行

```bash
bun run db:migrate
```

### 注意事項

- Vercel Postgres は接続数に制限があるため、Connection Pooling を使用することを推奨
- `POSTGRES_PRISMA_URL` は Connection Pooling を経由した URL
- `POSTGRES_URL_NON_POOLING` はマイグレーション用の直接接続 URL
- 本番環境とプレビュー環境で異なるデータベースを使用することを推奨

## デプロイフロー

### 通常のデプロイフロー

1. **開発**
   - `main` ブランチで開発
   - ローカルでテスト

2. **開発環境へデプロイ**
   - `main` ブランチへプッシュ
   - 自動的に開発環境（Development）へデプロイ

3. **本番環境へデプロイ**
   - `release` ブランチへマージ
   - 自動的に本番環境（Production）へデプロイ

### 手動デプロイ

緊急時や特定の環境へ手動でデプロイする場合：

```bash
# 開発環境
bun run dev-deploy

# 本番環境
bun run prod-deploy
```

## トラブルシューティング

### デプロイが失敗する場合

1. **ビルドエラー**
   - ローカルで `bun run build` を実行して確認
   - 型エラーや Lint エラーを修正

2. **環境変数の不足**
   - Vercel の環境変数設定を確認
   - 必要な環境変数がすべて設定されているか確認

3. **依存関係のエラー**
   - `package.json` の dependencies を確認
   - ローカルで `bun install` を実行して確認

### データベース接続エラー

1. **接続 URL の確認**
   - `DATABASE_URL` が正しく設定されているか確認
   - Vercel Postgres の環境変数が正しくマッピングされているか確認

2. **マイグレーションの実行**
   - データベーススキーマが最新か確認
   - 必要に応じてマイグレーションを実行

## 関連ドキュメント

- [インフラ構成](./infrastructure.md) - インフラ全体の構成
- [URL 設定](./url-config.md) - ログインチェック URL の設定
- [セットアップガイド](../getting-started.md) - 開発環境の構築
