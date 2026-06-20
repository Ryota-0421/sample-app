# メール送信ガイド（Resend + Next.js）

このドキュメントでは、Resend を使ったメール送信機能の実装方法について説明します。

**最終更新日**: 2026-01-02

## 目次

- [概要](#概要)
- [技術選定理由](#技術選定理由)
- [前提条件](#前提条件)
- [セットアップ手順](#セットアップ手順)
- [Auth用メール（Supabase Email Templates）](#auth用メールsupabase-email-templates)
- [アプリメール（lib/resend）](#アプリメールlibresend)
- [React Emailテンプレート](#react-emailテンプレート)
- [テスト方法](#テスト方法)
- [トラブルシューティング](#トラブルシューティング)

## 概要

このプロジェクトでは、メール送信に以下の構成を採用しています：

| 用途 | 実装方法 |
|------|----------|
| 認証メール（パスワードリセット、メール確認等） | Supabase Auth Email Templates |
| アプリメール（通知、アラート等） | `~/lib/resend` の `sendEmail` 等 → Resend |

```
[Auth関連メール]
┌─────────────────┐
│  Supabase Auth  │────▶ Supabase 組み込みメール送信
│  (Email Templates)     （ダッシュボードでカスタマイズ）
└─────────────────┘

[アプリメール]
┌─────────────────┐     ┌──────────────────────────────┐     ┌─────────┐
│  tRPC Router    │────▶│  lib/resend（sendEmail 等）   │────▶│ Resend  │
│  (API呼び出し)  │     │                              │     │  API    │
└─────────────────┘     └──────────────────────────────┘     └─────────┘
```

## 技術選定理由

### なぜResendか

- **開発者体験**: シンプルなAPI、優れたドキュメント
- **React Email対応**: Reactコンポーネントでメールテンプレートを作成可能
- **高い到達率**: DKIM/SPF/DMARC自動設定
- **リアルタイム分析**: 送信状況のモニタリング

### なぜAuth関連はSupabase Email Templatesか

- **シンプル**: Webhook設定不要、ダッシュボードで完結
- **セキュア**: 認証トークンの生成・検証をSupabaseが担当
- **カスタマイズ可能**: HTMLテンプレートで自由にデザイン

## 前提条件

実装前に以下を準備してください：

1. **Resendアカウント**（アプリメール用）
   - [Resend](https://resend.com) でアカウント作成
   - if-techプロジェクトに招待を受ける（または新規プロジェクト作成）

2. **ドメイン認証**
   - Resendダッシュボードでドメインを追加
   - DNS設定（DKIM、SPF、DMARC）を完了

## セットアップ手順

### 簡単セットアップ（推奨）

インタラクティブなセットアップスクリプトを使用：

```bash
bun run setup:email
```

このスクリプトでは以下の設定が対話形式で行えます：

0. **Resend チーム選択**（オプション） - 新規チーム作成または既存チーム選択
1. **Resend APIキー** - メール送信に必要なAPIキー
2. **送信元メールアドレス** - From欄に表示されるメールアドレス
3. **送信元名** - From欄に表示される名前
4. **カスタムドメイン設定** - 独自ドメインの登録・DNS設定・認証確認
5. **Vercel環境変数設定**（オプション） - 本番環境用の環境変数を自動設定
6. **Supabase Authテンプレート設定** - 認証メールのテンプレート設定
7. **テストメール送信**（オプション） - 設定確認用のテストメール送信

#### チーム管理

複数のプロジェクトを管理する場合、Resendのチーム機能を使用できます：

- **新規チーム作成**: プロジェクトごとに独立したAPIキー・ドメイン・請求を設定
- **既存チーム選択**: 既にあるチームに切り替え
- **スキップ**: デフォルトチーム（個人アカウント）を使用

チーム作成/選択後、そのチームのAPIキーを取得してください。

#### カスタムドメイン設定

`bun run setup:email` 実行時に「カスタムドメインを設定しますか？」と表示されます。

**選択肢：**
- `1) 新規ドメインを登録` - 新しいドメインをResendに追加
- `2) 既存ドメインの認証状況を確認` - 登録済みドメインの状態を確認
- `3) スキップ` - ドメイン設定をスキップ

**新規ドメイン登録の流れ：**
1. ドメイン名を入力（例: yourdomain.com）
2. Resend APIでドメインを登録
3. 必要なDNSレコード（SPF, DKIM, DMARC）が表示される
4. DNSプロバイダー（Cloudflare等）でレコードを設定
5. 認証完了後、送信元メールアドレスを更新

#### Cloudflare DNS設定（推奨）

Cloudflareをお使いの場合、ResendダッシュボードからワンクリックでDNS設定ができます。

##### CLI経由での設定

`bun run setup:email` 実行時に「Cloudflare を使用していますか？」と表示されます。

**手順:**
1. `bun run setup:email` を実行
2. 送信元メールアドレスを入力（例: `noreply@yourdomain.com`）
3. 「Cloudflare を使用していますか？」→ `y`（デフォルト）
4. ブラウザでResendダッシュボードが開く
5. 該当ドメインをクリック
6. **[Sign in with Cloudflare]** ボタンをクリック
7. Cloudflareにログインして認証を許可
8. DNSレコードが自動的に追加される
9. CLIに戻り、Enterキーを押す
10. 認証完了までポーリングで待機

##### 手動設定（Cloudflare以外のDNSプロバイダー）

1. `bun run setup:email` で表示されたDNSレコードを確認

2. DNSプロバイダーで以下のレコードを追加：

   | タイプ | 名前 | 値 | 備考 |
   |--------|------|-----|------|
   | MX | send | `feedback-smtp.us-east-1.amazonses.com` | 優先度: 10 |
   | TXT | resend._domainkey | `p=MIGfMA0GCSqGSIb3...` | DKIM署名 |
   | TXT | send | `v=spf1 include:amazonses.com ~all` | SPFレコード |

3. CLIでEnterキーを押してポーリング開始

##### 認証確認

CLIが自動的にポーリングして認証完了を待ちます：

```
[1/30] ステータス: pending (認証済みレコード: 1/3)
[2/30] ステータス: pending (認証済みレコード: 2/3)
...
✓ ドメイン認証が完了しました！
```

手動で確認する場合：
```bash
bun run setup:email
# → 2) 既存ドメインの認証状況を確認 を選択
```

#### Vercel 環境変数設定（オプション）

`bun run setup:email` 実行時に「Vercel に環境変数を設定しますか？」と表示されます。

**機能:**
- リンク済みプロジェクトの自動検出
- プロジェクト一覧から選択
- 環境選択（Production/Preview/Development/All）
- RESEND_API_KEY, RESEND_FROM_EMAIL, RESEND_FROM_NAME を自動設定

**手動で設定する場合:**
```bash
# 環境変数を追加
vercel env add RESEND_API_KEY
vercel env add RESEND_FROM_EMAIL
vercel env add RESEND_FROM_NAME
```

#### Supabase Auth メールテンプレート

Auth関連メール（サインアップ確認、パスワードリセット等）はSupabaseダッシュボードで設定します。

`bun run setup:email` 実行時に自動的にダッシュボードが開きます。

**設定するテンプレート（サンプルあり）:**

| テンプレート | サンプルファイル |
|------------|-----------------|
| Confirm signup | [docs/spec/templates/email/confirm-signup.md](../spec/templates/email/confirm-signup.md) |
| Magic Link | [docs/spec/templates/email/magic-link.md](../spec/templates/email/magic-link.md) |
| Change Email Address | [docs/spec/templates/email/change-email.md](../spec/templates/email/change-email.md) |
| Reset Password | [docs/spec/templates/email/reset-password.md](../spec/templates/email/reset-password.md) |

各ファイルに以下が含まれています：
- Subject（件名）のサンプル
- HTMLテンプレート
- 利用可能な変数一覧

**手動で設定する場合:**
1. [Supabaseダッシュボード](https://supabase.com/dashboard) にログイン
2. プロジェクトを選択
3. Authentication → Email Templates
4. 各テンプレートを編集

### 手動セットアップ

#### 1. Resend APIキーの取得

1. [Resend APIキー](https://resend.com/api-keys) にアクセス
2. 「Create API Key」をクリック
3. 設定：
   - Name: `nextjs-app`
   - Permission: `Sending access`（セキュリティのため）
   - Domain: 使用するドメインを選択
4. 生成されたAPIキーをコピー（一度しか表示されません）

#### 2. 環境変数の設定

`.env` に追加：

```bash
# Resend (メール送信サービス)
RESEND_API_KEY=re_xxxxx
RESEND_FROM_EMAIL=noreply@yourdomain.com
RESEND_FROM_NAME=Your App

# サイトURL
NEXT_PUBLIC_SITE_URL=https://yourdomain.com
NEXT_PUBLIC_APP_NAME=Your App
```

#### 3. Vercel環境変数（本番用）

Vercelダッシュボードまたは`vercel env`コマンドで設定：

```bash
vercel env add RESEND_API_KEY
vercel env add RESEND_FROM_EMAIL
vercel env add RESEND_FROM_NAME
```

## Auth用メール（Supabase Email Templates）

Supabase Authの認証メール（パスワードリセット、メール確認、マジックリンク等）は、Supabaseの組み込み機能を使用します。

### 対応するメールタイプ

| タイプ | 説明 |
|--------|------|
| Confirm signup | メールアドレス確認 |
| Reset password | パスワードリセット |
| Magic Link | マジックリンクログイン |
| Invite user | チーム招待 |
| Change Email Address | メールアドレス変更確認 |

### Supabaseダッシュボード設定

1. [Supabaseダッシュボード](https://supabase.com/dashboard) にアクセス
2. プロジェクトを選択 → **Authentication** → **Email Templates**
3. 各テンプレートをカスタマイズ：
   - **Subject**: メールの件名
   - **Message**: HTMLテンプレート（`{{ .ConfirmationURL }}` などの変数を使用）

### テンプレート例（パスワードリセット）

```html
<h2>パスワードをリセット</h2>
<p>以下のリンクをクリックしてパスワードをリセットしてください：</p>
<p><a href="{{ .ConfirmationURL }}">パスワードをリセット</a></p>
<p>このリンクは24時間有効です。</p>
```

### 利用可能な変数

| 変数 | 説明 |
|------|------|
| `{{ .ConfirmationURL }}` | 確認用URL |
| `{{ .Token }}` | 確認トークン |
| `{{ .TokenHash }}` | トークンハッシュ |
| `{{ .SiteURL }}` | サイトURL |

## アプリメール（lib/resend）

認証以外の一般的なメール送信（通知、アラート、確認メール等）に使用します。実装の中心は `~/lib/resend` の `sendEmail`（およびテンプレ用の `sendWelcomeEmail` 等）です。tRPC からは `server/router/dev/email.ts` が同モジュールを呼び出します。

### sendEmail の使用

```typescript
import { sendEmail } from '~/lib/resend'

// 基本的なメール送信
await sendEmail({
  to: 'user@example.com',
  subject: '通知',
  html: '<h1>お知らせ</h1><p>新しい通知があります。</p>'
})

// 複数の宛先
await sendEmail({
  to: ['user1@example.com', 'user2@example.com'],
  subject: 'お知らせ',
  html: '<p>一斉送信メール</p>'
})
```

### tRPCルーターからの使用例

```typescript
import { z } from 'zod'
import { sendEmail } from '~/lib/resend'
import { adminProcedure, router } from '~/lib/trpc/trpc'

export const notificationRouter = router({
  sendEmail: adminProcedure
    .input(
      z.object({
        to: z.union([z.string().email(), z.array(z.string().email())]),
        subject: z.string(),
        html: z.string()
      })
    )
    .mutation(async ({ input }) => {
      return await sendEmail(input)
    })
})
```

## React Emailテンプレート

メールテンプレートには [React Email](https://react.email/) を使用できます。

### 公式リソース

- [React Email ドキュメント](https://react.email/docs/introduction)
- [React Email コンポーネント一覧](https://react.email/components)
- [Resend + React Email](https://resend.com/docs/send-with-react-email)

### インストール（オプション）

```bash
bun add @react-email/components
```

### 基本構造

```typescript
import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Text,
} from '@react-email/components'
import { render } from '@react-email/render'
import { sendEmail } from '~/lib/resend'

function WelcomeEmail({ username }: { username: string }) {
  return (
    <Html>
      <Head />
      <Preview>ようこそ！</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={h1}>ようこそ、{username}さん！</Heading>
          <Text style={text}>
            アカウントの作成ありがとうございます。
          </Text>
          <Link href="https://yourdomain.com/dashboard" style={link}>
            ダッシュボードへ
          </Link>
        </Container>
      </Body>
    </Html>
  )
}

// HTMLに変換して送信
const html = await render(<WelcomeEmail username="田中" />)
await sendEmail({
  to: 'user@example.com',
  subject: 'ようこそ！',
  html
})
```

## テスト方法

### ローカル開発

```bash
# 開発サーバーを起動
bun dev
```

### Resendテストモード

開発中は `@resend.dev` ドメインを使用：

```bash
# .env
RESEND_FROM_EMAIL=onboarding@resend.dev  # 検証不要のテストドメイン
```

### テストアカウントでの確認

1. ローカル開発サーバーを起動
2. サインアップ/パスワードリセットをテスト
3. Resendダッシュボードで送信ログを確認

## トラブルシューティング

### メールが送信されない

1. **APIキーの確認**
   - `.env` の `RESEND_API_KEY` が正しいか確認
   - Resendダッシュボードでキーが有効か確認

2. **ドメイン認証の確認**
   - Resendダッシュボードでドメインのステータスが「Verified」か確認
   - DNS設定が正しく反映されているか確認

3. **ログの確認**
   - 開発サーバーのコンソールログを確認
   - Vercelの場合は Function Logs を確認

### ドメイン認証が完了しない

1. **Cloudflareの場合**
   - MXレコードのプロキシが「DNS only」になっているか確認
   - DNSの伝播に時間がかかる場合があるため、数分〜数時間待つ

2. **DNS設定の確認**
   ```bash
   # MXレコードの確認
   dig MX send.yourdomain.com

   # TXTレコードの確認
   dig TXT resend._domainkey.yourdomain.com
   ```

### Auth関連メールが届かない

1. **Supabaseダッシュボードを確認**
   - Authentication → Email Templates でテンプレートが設定されているか確認
   - Authentication → URL Configuration でSite URLが正しいか確認

2. **スパムフォルダを確認**
   - 初回は迷惑メールフォルダに振り分けられることがあります

### レート制限

Resend APIのレート制限：
- 全エンドポイント: 2リクエスト/秒
- 大量送信が必要な場合はキューイングを実装

## 関連ドキュメント

- [技術スタック](./tech-stack.md) - 使用技術一覧
- [アーキテクチャ](./architecture.md) - プロジェクト構造
- [Resend公式ドキュメント](https://resend.com/docs)
- [Supabase Email Templates](https://supabase.com/docs/guides/auth/auth-email-templates)
- [React Email](https://react.email/)
