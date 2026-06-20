import { Resend } from 'resend'
import type { CreateEmailOptions } from 'resend'

// Resendクライアントの初期化（APIキーがない場合はダミーキーを使用）
const apiKey = process.env.RESEND_API_KEY || 're_dummy_key'
export const resend = new Resend(apiKey)

// APIキーが設定されているかチェック
export const isResendConfigured = () => {
  return (
    !!process.env.RESEND_API_KEY &&
    process.env.RESEND_API_KEY !== 're_dummy_key'
  )
}

// メールテンプレートの型定義
export type EmailOptions = {
  to: string | string[]
  from?: string
  subject: string
  html?: string
  text?: string
  cc?: string | string[]
  bcc?: string | string[]
  replyTo?: string | string[]
  attachments?: Array<{
    filename: string
    content: Buffer | string
  }>
}

// デフォルトの送信元アドレス
const getDefaultFromEmail = () =>
  process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev'

// メール送信の共通関数
export async function sendEmail(options: EmailOptions) {
  const from = options.from || getDefaultFromEmail()

  // APIキーが設定されていない場合は警告を出して成功を返す（開発用）
  if (!isResendConfigured()) {
    console.warn(
      '⚠️ Resend APIキーが設定されていません。メール送信をスキップします。'
    )
    console.log('📧 送信予定だったメール内容:', {
      to: options.to,
      subject: options.subject,
      from
    })
    return {
      success: true,
      data: {
        id: 'mock-email-id',
        from,
        to: options.to,
        created_at: new Date().toISOString()
      }
    }
  }

  try {
    // Resend APIに送信するデータを構築
    const emailData: CreateEmailOptions = options.html
      ? {
          from,
          to: options.to,
          subject: options.subject,
          html: options.html,
          cc: options.cc,
          bcc: options.bcc,
          replyTo: options.replyTo as string | undefined,
          attachments: options.attachments
        }
      : {
          from,
          to: options.to,
          subject: options.subject,
          text: options.text || '',
          cc: options.cc,
          bcc: options.bcc,
          replyTo: options.replyTo as string | undefined,
          attachments: options.attachments
        }

    const { data, error } = await resend.emails.send(emailData)

    if (error) {
      console.error('メール送信エラー:', error)
      throw new Error(`メール送信に失敗しました: ${error.message}`)
    }

    return { success: true, data }
  } catch (error) {
    console.error('メール送信エラー:', error)
    throw error
  }
}

// テンプレート化されたメール送信関数
export async function sendWelcomeEmail(to: string, name: string) {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h1 style="color: #333;">ようこそ、${name}さん！</h1>
      <p style="color: #666;">アカウントの登録が完了しました。</p>
      <p style="color: #666;">これから素晴らしい体験をお楽しみください。</p>
      <div style="margin-top: 30px; padding: 20px; background-color: #f5f5f5; border-radius: 5px;">
        <p style="margin: 0; color: #999; font-size: 12px;">
          このメールは自動送信されています。返信は不要です。
        </p>
      </div>
    </div>
  `

  return sendEmail({
    to,
    subject: `ようこそ、${name}さん！`,
    html
  })
}

// パスワードリセットメール
export async function sendPasswordResetEmail(to: string, resetLink: string) {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h1 style="color: #333;">パスワードリセット</h1>
      <p style="color: #666;">パスワードをリセットするには、以下のリンクをクリックしてください。</p>
      <div style="margin: 30px 0;">
        <a href="${resetLink}" style="display: inline-block; padding: 12px 24px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px;">
          パスワードをリセット
        </a>
      </div>
      <p style="color: #999; font-size: 14px;">
        このリンクは24時間有効です。心当たりがない場合は、このメールを無視してください。
      </p>
    </div>
  `

  return sendEmail({
    to,
    subject: 'パスワードリセットのご案内',
    html
  })
}

// テストメール送信関数
export async function sendTestEmail(to: string) {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h1 style="color: #333;">テストメール</h1>
      <p style="color: #666;">これはResendを使用したテストメールです。</p>
      <div style="margin: 20px 0; padding: 15px; background-color: #e7f3ff; border-left: 4px solid #2196F3;">
        <p style="margin: 0; color: #333;">
          <strong>送信日時:</strong> ${new Date().toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' })}
        </p>
      </div>
      <p style="color: #666;">メール送信機能が正常に動作しています。</p>
    </div>
  `

  return sendEmail({
    to,
    subject: 'Resend テストメール',
    html
  })
}
