import { z } from 'zod'

// メール送信スキーマ
export const sendEmailSchema = z.object({
  to: z.string().email('有効なメールアドレスを入力してください'),
  subject: z.string().min(1, '件名を入力してください'),
  message: z.string().min(1, 'メッセージを入力してください'),
  type: z.enum(['text', 'html']).default('html'),
  from: z.string().email('有効なメールアドレスを入力してください').optional()
})

export const sendTestEmailSchema = z.object({
  to: z.string().email('有効なメールアドレスを入力してください')
})

export const sendWelcomeEmailSchema = z.object({
  to: z.string().email('有効なメールアドレスを入力してください'),
  name: z.string().min(1, '名前を入力してください')
})

// 型定義のエクスポート
export type SendEmailInput = z.infer<typeof sendEmailSchema>
export type SendTestEmailInput = z.infer<typeof sendTestEmailSchema>
export type SendWelcomeEmailInput = z.infer<typeof sendWelcomeEmailSchema>
