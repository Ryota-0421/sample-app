import { router } from '~/lib/trpc/trpc'
import { devProcedure } from '~/server/middleware'
import {
  sendTestEmail,
  sendWelcomeEmail,
  sendEmail,
  isResendConfigured
} from '~/lib/resend'
import { ExternalServiceError } from '~/server/lib/errors'
import {
  sendEmailSchema,
  sendTestEmailSchema,
  sendWelcomeEmailSchema
} from '~/schema/email'

export const emailRouter = router({
  // 設定状態の確認
  checkConfig: devProcedure.query(async () => {
    const configured = isResendConfigured()
    return {
      configured,
      message: configured
        ? 'Resend APIが正しく設定されています'
        : 'Resend APIキーが設定されていません。.envファイルにRESEND_API_KEYを設定してください',
      fromEmail: process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev'
    }
  }),

  // カスタムメール送信
  send: devProcedure.input(sendEmailSchema).mutation(async ({ input }) => {
    try {
      const result = await sendEmail({
        to: input.to,
        subject: input.subject,
        [input.type]: input.message,
        from: input.from
      })

      return {
        success: true,
        message: 'メールを送信しました',
        data: result.data
      }
    } catch (error) {
      console.error('メール送信エラー:', error)
      throw new ExternalServiceError('Resend', error)
    }
  }),

  // テストメール送信
  sendTest: devProcedure
    .input(sendTestEmailSchema)
    .mutation(async ({ input }) => {
      try {
        const result = await sendTestEmail(input.to)

        return {
          success: true,
          message: 'テストメールを送信しました',
          data: result.data
        }
      } catch (error) {
        console.error('テストメール送信エラー:', error)
        throw new ExternalServiceError('Resend', error)
      }
    }),

  // ウェルカムメール送信
  sendWelcome: devProcedure
    .input(sendWelcomeEmailSchema)
    .mutation(async ({ input }) => {
      try {
        const result = await sendWelcomeEmail(input.to, input.name)

        return {
          success: true,
          message: 'ウェルカムメールを送信しました',
          data: result.data
        }
      } catch (error) {
        console.error('ウェルカムメール送信エラー:', error)
        throw new ExternalServiceError('Resend', error)
      }
    }),

  // メール送信履歴の取得（モック）
  getHistory: devProcedure.query(async () => {
    // 実際の実装では、DBから送信履歴を取得
    return [
      {
        id: '1',
        to: 'test@example.com',
        subject: 'テストメール',
        sentAt: new Date().toISOString(),
        status: 'delivered'
      }
    ]
  })
})
