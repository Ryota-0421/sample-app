# クラウド環境セットアップガイド

## 機能

- Supabase（+devブランチ）・Vercel作成
- Vercel（Production・Development・Preview）とローカル（.env.example）の環境変数設定
- Vercelの一部設定（Region/Domain）

## 前提条件

以下のCLIツールがインストールされていること：

```bash
# Supabase CLI
brew install supabase/tap/supabase
supabase login

# Vercel CLI
bun add -g vercel
vercel login

# jq (JSON処理用)
brew install jq
```

## セットアップ実行

```bash
bun run setup:cloud
```

## 処理フロー

### 1. 前提条件チェック
- supabase CLI、vercel CLI、jq のインストール確認

### 2. セットアップ対象の選択
```
1) Supabase のみ
2) Vercel 環境変数のみ（既存Supabaseプロジェクトを使用）
3) 両方（Supabase作成 → Vercel環境変数設定）
```

### 3. release ブランチ作成
- Vercel本番環境用の `release` ブランチを作成
- ブランチ構成: `release` (Production) / `main` (Preview/Development)

### 4. Supabase プロジェクト作成
- Organization ID 入力（デフォルト: uwrvkyeltfwaxewyshob）
- プロジェクト名入力（デフォルト: gitリポジトリ名）
- リージョン: ap-northeast-1 (Tokyo) 固定
- DBパスワード: 自動生成（32文字）
- API Key 自動取得
- dev ブランチ作成（オプション、Pro プラン以上）

### 5. Vercel 環境変数設定

| 環境 | ブランチ | 設定元 |
|-----|---------|-------|
| Production | release | Supabase main (Production) |
| Preview/Development | main | .env.example |

設定される環境変数：
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY`
- `SUPABASE_SECRET_KEY`
- `POSTGRES_URL`
- `DIRECT_URL`

### 6. Preview ドメイン設定（オプション）
- ドメイン: `dev-{PROJECT_NAME}.if-tech-system.app`
- main ブランチに紐付け
- Vercel Token が必要（https://vercel.com/account/tokens）

## 自動設定される項目

| 項目 | 方法 |
|-----|------|
| Supabase プロジェクト | CLI |
| Supabase リージョン (Tokyo) | CLI |
| Supabase API Key 取得 | CLI |
| Vercel 環境変数 | CLI |
| Vercel Function リージョン (Tokyo) | vercel.json |
| Preview ドメイン + ブランチ紐付け | CLI + REST API |

## 手動設定が必要な項目

### 1. Supabase 認証プロバイダー
```
https://supabase.com/dashboard/project/{PROJECT_REF}/auth/providers
```
- Google、GitHub 等の OAuth 設定

### 2. Vercel GitHub 連携
```
https://vercel.com/{TEAM}/{PROJECT}/settings/git
```
- リポジトリの連携設定

### 3. Vercel ブランチ設定
```
https://vercel.com/{TEAM}/{PROJECT}/settings/git
```
- Production Branch: `release`
- Preview Branch: `main`

## 出力ファイル

| ファイル | 内容 |
|---------|------|
| `.env.example` | Supabase dev環境の値（コメント付き） |
| `.vercel/` | Vercel プロジェクトリンク情報 |

## トラブルシューティング

### API Key 取得に失敗する
プロジェクト作成直後は数秒待つ必要があります。再度実行するか、Dashboard から手動取得してください。

### ドメイン追加に失敗する
既に他のプロジェクトで使用されている可能性があります。Vercel サポートに連絡してドメインを解放してもらう必要があります。

### Function リージョンが反映されない
`vercel.json` の設定は新しいデプロイ後に反映されます。コミット＆プッシュまたは `vercel deploy` を実行してください。

---

# クラウドプロジェクト削除手順

デバッグや再セットアップのためにプロジェクトを削除する手順です。

## Supabase プロジェクト削除

### CLI で削除

```bash
# プロジェクト一覧を確認
supabase projects list

# プロジェクトを削除（PROJECT_REF は参照ID）
supabase projects delete <PROJECT_REF>
```

### Dashboard で削除

1. https://supabase.com/dashboard にアクセス
2. 削除したいプロジェクトを選択
3. **Settings** → **General**
4. ページ下部の **Delete project** をクリック
5. プロジェクト名を入力して確認

## Vercel プロジェクト削除

### CLI で削除

```bash
# プロジェクト一覧を確認
vercel projects ls

# プロジェクトを削除
vercel projects rm <PROJECT_NAME>
```

### Dashboard で削除

1. https://vercel.com/dashboard にアクセス
2. 削除したいプロジェクトを選択
3. **Settings** → **General**
4. ページ下部の **Delete Project** をクリック
5. プロジェクト名を入力して確認

## ローカル設定のクリーンアップ

```bash
# Vercel リンク解除
rm -rf .vercel

# Supabase リンク解除（存在する場合）
rm -rf supabase/.temp

# 環境変数ファイルをリセット（必要に応じて）
cp .env.example .env
```

## 再セットアップ

```bash
bun run setup:cloud
```

## 注意事項

- **本番環境のプロジェクトは削除しないでください**
- Supabase プロジェクト削除は**取り消しできません**
- 削除前にデータのバックアップを検討してください
- Vercel プロジェクト削除後、カスタムドメイン設定は失われます
