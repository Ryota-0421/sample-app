# インフラ構成

このドキュメントでは、プロジェクトのインフラ構成と設定について説明します。

**最終更新日**: 2025-12-12

## 目次

- [環境情報](#環境情報)
- [Vercel EdgeConfig の設定](#vercel-edgeconfigの設定)
- [CORS 設定](#cors設定)
- [Supabase 設定](#supabase設定)
- [CI/CD](#cicd)

## 環境情報

### デプロイ環境

- **Production**: https://template-nextjs-swart.vercel.app/
- **Development**: https://template-nextjs-git-main-if-app.vercel.app/
- **Local**: http://localhost:3000

### インフラ構成

- **Nextjs**: Vercel
- **DB**: Supabase Postgres (Prisma)
- **Auth**: Supabase Auth
- **Storage**: Supabase Storage
- **CI/CD**: GitHub Actions

## Vercel EdgeConfig の設定

EdgeConfig は、Vercel のエッジネットワーク上でグローバルに利用可能な設定ストアです。メンテナンスモードの切り替えなど、動的な設定管理に使用します。

### ストア作成

1. Vercel にログインして、プロジェクト内の Storage で「Create Database」を押下する
2. ダイアログの「Edge Config」を選択し、「Continue」を押下する
3. 任意の名前を入れて「Create」を押下する
4. 接続情報の環境変数を適用したい環境名にチェックを入れて「Connect」を押下する

### 接続情報のコピー＆ペースト

1. Vercel にログインして、プロジェクト内の Settings から「Environment Variables」を選択する
2. 環境変数「EDGE_CONFIG」を探し、値をコピーする
3. `.env.sample` の「EDGE_CONFIG」に値を貼り付ける

```bash
# Vercel Edge Config
EDGE_CONFIG=https://edge-config.vercel.com/ecfg_1eu8awqgc5qndq8aqfp94apgyidg?token=deee71c5-99f0-43f0-ac58-6c2c8aed844b
```

### ストア内容の編集

1. Vercel にログインして、プロジェクト内の Storage で編集したい EdgeConfigStore を選択する
2. Store Items の下部にエディタがあり、「Click to Edit」を押下する
3. 値を編集し、「Save」を押下する

```json
{
  "isMaintenanceMode": false
}
```

### 実装例

`isMaintenanceMode` が `true` の場合の転送処理の実装例は、`middleware.ts` を参照してください。

```ts
const MAINTENANCE_URL: string = "/maintenance";

export async function checkMaintenanceModeByEdgeConfig(req: NextRequest) {
  if (isLocal === true || EDGE_CONFIG === "") return undefined;
  if (req.nextUrl.pathname === MAINTENANCE_URL) return undefined;

  const isMaintenanceMode = await get<boolean>("isMaintenanceMode");

  if (isMaintenanceMode === true) {
    const url = req.nextUrl.clone();
    url.pathname = MAINTENANCE_URL;

    return NextResponse.redirect(url);
  }

  return undefined;
}
```

## CORS 設定

Vercel へデプロイする際は、`CORS_PROD_URL`、`CORS_PREV_URL` を Vercel の環境変数に設定する必要があります。

### 環境変数の設定

```bash
# VERCEL_ENV=productionの際に使用する「https://ドメイン」を設定
CORS_PROD_URL=https://production-domain.com

# VERCEL_ENV=previewの際に使用する「https://ドメイン」を設定
CORS_PREV_URL=https://preview-domain.com

# VERCEL_ENV=developmentの際に使用する「https://ドメイン」を設定
CORS_DEV_URL=https://development-domain.com

# ローカル環境の「http://ドメイン:ポート番号」を設定
CORS_LOCAL_URL=http://localhost:3000
```

### 設定場所

- **ローカル環境**: `.env` ファイル
- **Vercel 環境**: `Vercel` > `Settings` > `Environment Variables`

## Supabase 設定

### 環境別のプロジェクト作成

1. dev 環境と prod 環境で Supabase プロジェクトを分けて作成する
2. Authentication でメール認証や Google 認証を有効にする
3. URL と KEY を、dev は `.env` ファイルにコピペ、prod は Vercel の環境変数に設定する

### 主な設定内容

- **Supabase URL**: プロジェクトの URL
- **Supabase Anon Key**: 公開可能な匿名キー
- **Supabase Service Role Key**: サーバーサイドで使用する管理者キー（機密情報）

## CI/CD

GitHub Actions を利用して CI/CD を行います。

### CI: コミット時に品質チェック

- **Type**: `bun run typecheck`
- **Lint**: `bun run lint:check`
- **Format**: `bun run lint:check`
- **Build**: `bun run build`
- **単体テスト**: `bun run test`

### CD: Vercel へのデプロイ

- **main ブランチ**: dev 環境へデプロイ
- **release ブランチ**: prod 環境へデプロイ

### 初期設定

#### 1. 手動デプロイ設定

```bash
bun run dev-deploy
```

`.vercel` ディレクトリが作成されます。

#### 2. 自動デプロイ設定

**Vercel での設定**:

1. Project > Settings > Git
2. GitHub 連携を行う
3. リポジトリを選択
4. Production Branch: `release` に設定する（事前に作らないとエラーになる）

設定ページ: https://vercel.com/if-app/template-nextjs-reactnative/settings/git

**GitHub Actions での設定**:

もしくは、GitHub Actions から自動デプロイ設定を行います。

GitHub > リポジトリ > Settings > Actions secrets and variables にて Vercel トークンの設定をします。

- **ORG_ID**: `team_X0xeBgqRASts3wkAxQQAhTJe`（`.vercel/project.json` 参照）
- **PROJECT_ID**: `prj_~~~~~~~~~`（`.vercel/project.json` 参照）
- **VERCEL_TOKEN**: https://vercel.com/account/tokens でリポジトリ名-github を作成

## 関連ドキュメント

- [Vercel セットアップ](./vercel-setup.md) - Vercel の詳細設定
- [URL 設定](./url-config.md) - ログインチェック URL の設定
- [セットアップガイド](../getting-started.md) - 開発環境の構築
