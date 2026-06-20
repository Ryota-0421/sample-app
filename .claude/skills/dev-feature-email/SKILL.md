---
name: dev-feature-email
description: Resendを使ったトランザクションメール送信機能を実装します。「メール送信を実装したい」「通知メールを送りたい」「Resendの使い方は？」「メールテンプレートを作りたい」といったメール機能開発に最適です。
---

# メール送信機能開発スキル

このスキルは、Resendを使ったトランザクションメール送信機能を、このテンプレートのアーキテクチャに沿って実装します。
認証関連メール（パスワードリセット等）はSupabase Authが担当するため、このスキルではビジネスメール（通知・お問い合わせ等）のみ扱います。

## いつ使用するか

- 「メール送信を実装したい」
- 「通知メールを送りたい」
- 「Resendの使い方は？」
- 「メールテンプレートを作りたい」
- 「ウェルカムメールを送りたい」
- 「お問い合わせフォームのメール送信」

## 事前読み込みファイル

- `server/router/index.ts`
- `util/env.ts`
- `prisma/schema.prisma`

## サブエージェント体制

| フェーズ | 担当 | 役割 |
|---------|------|------|
| 設計 | planner | メールテンプレート設計・送信トリガー設計 |
| 実装 | implementer | メールサービス・テンプレート・トリガー実装 |
| 品質チェック | checker | 型チェック・リンター |

---

## アーキテクチャ

```
[トリガー]        → [メールサービス]    → [Resend API]
 tRPC mutation       テンプレート選択       メール配信
 Webhook             パラメータ埋め込み
 Cron                送信ログ保存
```


## Reference: 必要なライブラリ

```bash
# Resend（推奨）
bun add resend

# Reactメールテンプレート
bun add @react-email/components react-email
bun add -d @react-email/render
```

---

## Reference: 環境変数

### `util/env.ts` に追加

```typescript
export const RESEND_API_KEY = process.env.RESEND_API_KEY ?? ''
export const EMAIL_FROM = process.env.EMAIL_FROM ?? 'noreply@example.com'
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? 'MyApp'
```

---

## Reference: メールクライアント設定

### `lib/email/client.ts`

```typescript
import { Resend } from 'resend'
import { RESEND_API_KEY } from '~/util/env'

export const resend = new Resend(RESEND_API_KEY)
```

---

## Reference: メールテンプレート（React Email）

### `server/email/templates/WelcomeEmail.tsx`

```tsx
import {
  Body, Container, Head, Heading, Html, Link,
  Preview, Section, Text, Hr, Tailwind,
} from '@react-email/components'
import { APP_NAME } from '~/util/env'

type WelcomeEmailProps = {
  userName: string
  loginUrl: string
}

export const WelcomeEmail = ({ userName, loginUrl }: WelcomeEmailProps) => (
  <Html>
    <Head />
    <Preview>{APP_NAME}へようこそ</Preview>
    <Tailwind>
      <Body className="bg-gray-50 font-sans">
        <Container className="mx-auto max-w-[560px] p-5">
          <Heading className="text-2xl font-bold text-gray-900">
            {APP_NAME}へようこそ
          </Heading>
          <Text className="text-base text-gray-700">
            {userName}さん、ご登録ありがとうございます。
          </Text>
          <Section className="my-6">
            <Link
              href={loginUrl}
              className="rounded-md bg-blue-600 px-6 py-3 text-white no-underline"
            >
              ログインする
            </Link>
          </Section>
          <Hr className="border-gray-200" />
          <Text className="text-xs text-gray-400">
            このメールは{APP_NAME}から自動送信されています。
          </Text>
        </Container>
      </Body>
    </Tailwind>
  </Html>
)
```

### `server/email/templates/NotificationEmail.tsx`

```tsx
import {
  Body, Container, Head, Heading, Html,
  Preview, Text, Hr, Tailwind,
} from '@react-email/components'
import { APP_NAME } from '~/util/env'

type NotificationEmailProps = {
  userName: string
  title: string
  body: string
}

export const NotificationEmail = ({
  userName,
  title,
  body,
}: NotificationEmailProps) => (
  <Html>
    <Head />
    <Preview>{title}</Preview>
    <Tailwind>
      <Body className="bg-gray-50 font-sans">
        <Container className="mx-auto max-w-[560px] p-5">
          <Heading className="text-xl font-bold text-gray-900">{title}</Heading>
          <Text className="text-base text-gray-700">
            {userName}さん
          </Text>
          <Text className="text-base text-gray-700">{body}</Text>
          <Hr className="border-gray-200" />
          <Text className="text-xs text-gray-400">
            このメールは{APP_NAME}から自動送信されています。
          </Text>
        </Container>
      </Body>
    </Tailwind>
  </Html>
)
```

---

## Reference: メール送信（このリポジトリ）

アプリからの送信は **`~/lib/resend`** の `sendEmail` / `sendWelcomeEmail` / `sendTestEmail` 等を使う。tRPC の開発用ルートは `server/router/dev/email.ts` が同モジュールを呼ぶ。詳細は `docs/development/email-guide.md`。

### 汎用送信（HTML）

```typescript
import { sendEmail } from '~/lib/resend'

await sendEmail({
  to: 'user@example.com',
  subject: '件名',
  html: '<p>本文</p>'
})
```

### ウェルカム（既存ヘルパー）

```typescript
import { sendWelcomeEmail } from '~/lib/resend'

await sendWelcomeEmail(to, name)
```

---

## Reference: Router層での利用

### `server/router/user.ts` （既存routerに追加）

```typescript
import { sendWelcomeEmail } from '~/lib/resend'

// ユーザー登録後のウェルカムメール送信例
create: adminProcedure
  .input(UserCreateSchema)
  .mutation(async ({ input }) => {
    const user = await userRepository.create(input)

    sendWelcomeEmail(user.email ?? '', user.name ?? 'ユーザー').catch(
      (err) => {
        console.error('Welcome email failed:', err)
      }
    )

    return user
  }),
```

---

## Reference: お問い合わせフォームの例

### `server/router/contact.ts`

```typescript
import { z } from 'zod'
import { router } from '~/lib/trpc/trpc'
import { publicProcedure } from '../middleware'
import { sendEmail } from '~/lib/resend'

const ContactSchema = z.object({
  name: z.string().min(1, '名前を入力してください'),
  email: z.string().email('正しいメールアドレスを入力してください'),
  message: z.string().min(1, 'メッセージを入力してください').max(5000),
})

const publicRouter = router({
  send: publicProcedure
    .input(ContactSchema)
    .mutation(async ({ input }) => {
      // 管理者への通知メール
      await sendEmail({
        to: process.env.ADMIN_EMAIL ?? '',
        subject: `お問い合わせ: ${input.name}`,
        html: `<p>名前: ${input.name}</p><p>メール: ${input.email}</p><p>${input.message}</p>`
      })

      await sendEmail({
        to: input.email,
        subject: 'お問い合わせを受け付けました',
        html:
          '<p>お問い合わせありがとうございます。内容を確認次第、ご連絡いたします。</p>'
      })

      return { success: true }
    }),
})

export const contactRouter = router({ public: publicRouter })
```

---

## Reference: メール送信ログ（オプション）

### Prismaモデル

```prisma
model EmailLog {
  id        String   @id @default(cuid())
  to        String
  subject   String
  template  String   // "welcome", "notification" etc.
  status    String   // "sent", "failed"
  error     String?
  createdAt DateTime @default(now())

  @@index([to])
  @@index([createdAt])
}
```

---

## 実装チェックリスト

- [ ] Resendアカウント作成・APIキー取得
- [ ] ドメイン認証設定（SPF/DKIM）
- [ ] 環境変数設定（RESEND_API_KEY, EMAIL_FROM）
- [ ] ライブラリインストール（resend, @react-email/*）
- [ ] `~/lib/resend` の送信関数を確認・拡張
- [ ] 必要なら React Email テンプレートと `render` 後に `sendEmail`
- [ ] Router層にメール送信トリガー追加
- [ ] 型チェック・リンター通過
- [ ] テストメール送信確認
- [ ] 本番ドメインでの送信確認
