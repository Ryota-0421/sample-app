import { openai } from '@ai-sdk/openai'
import { streamText, type UIMessage, convertToModelMessages } from 'ai'
import { getCurrentUser } from '~/lib/auth'

export const maxDuration = 30

const MAX_MESSAGE_LENGTH = 4000
const MAX_MESSAGES = 50

/**
 * セキュリティ:
 * - 認証必須化（OpenAI クレジット枯渇 / 経済的DoS 対策）
 * - メッセージ長・件数の上限を設定
 */
export const POST = async (req: Request) => {
  const user = await getCurrentUser()
  if (!user) {
    return new Response('Unauthorized', { status: 401 })
  }

  const { messages } = (await req.json()) as {
    messages: UIMessage[]
  }

  if (!Array.isArray(messages) || messages.length === 0) {
    return new Response('Invalid messages', { status: 400 })
  }
  if (messages.length > MAX_MESSAGES) {
    return new Response('Too many messages', { status: 400 })
  }
  for (const m of messages) {
    const text = JSON.stringify(m)
    if (text.length > MAX_MESSAGE_LENGTH) {
      return new Response('Message too long', { status: 400 })
    }
  }

  const result = streamText({
    model: openai('gpt-4.1-nano'),
    system: 'あなたは親切なアシスタントです。日本語で回答してください。',
    messages: await convertToModelMessages(messages)
  })

  return result.toUIMessageStreamResponse()
}
