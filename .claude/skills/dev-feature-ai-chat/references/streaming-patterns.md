# ストリーミング・AIチャットパターンリファレンス

## 必要なライブラリ

```bash
# OpenAI API
bun add openai
```

---

## 環境変数

### `util/env.ts` に追加

```typescript
export const OPENAI_API_KEY = process.env.OPENAI_API_KEY ?? ''
```

---

## AIクライアント設定

### `lib/ai/client.ts`

```typescript
import OpenAI from 'openai'
import { OPENAI_API_KEY } from '~/util/env'

export const openai = new OpenAI({
  apiKey: OPENAI_API_KEY,
})

// システムプロンプトの定義
export const SYSTEM_PROMPTS = {
  default: 'あなたは親切で知識豊富なアシスタントです。日本語で回答してください。',
  summary: '与えられたテキストを簡潔に要約してください。日本語で回答してください。',
} as const satisfies Record<string, string>

export type SystemPromptKey = keyof typeof SYSTEM_PROMPTS
```

---

## ストリーミング Route Handler

### `src/app/api/chat/route.ts`

```typescript
import { openai, SYSTEM_PROMPTS } from '~/lib/ai/client'
import { createClient } from '~/lib/supabase/server'
import { NextRequest } from 'next/server'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  // Auth check
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return new Response('Unauthorized', { status: 401 })
  }

  const { messages, systemPrompt = 'default' } = await req.json()

  const systemContent = SYSTEM_PROMPTS[systemPrompt as keyof typeof SYSTEM_PROMPTS]
    ?? SYSTEM_PROMPTS.default

  const stream = await openai.chat.completions.create({
    model: 'gpt-4o',
    max_tokens: 4096,
    stream: true,
    messages: [
      { role: 'system', content: systemContent },
      ...messages,
    ],
  })

  // SSE response
  const encoder = new TextEncoder()
  const readable = new ReadableStream({
    async start(controller) {
      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta?.content
        if (delta) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ text: delta })}\n\n`)
          )
        }
      }

      controller.enqueue(
        encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`)
      )
      controller.close()
    },
  })

  return new Response(readable, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  })
}
```

---

## 非ストリーミング tRPC（要約等）

### `server/router/ai.ts`

```typescript
import { z } from 'zod'
import { router } from '~/lib/trpc/trpc'
import { userProcedure } from '../middleware'
import { openai, SYSTEM_PROMPTS } from '~/lib/ai/client'

const userRouter = router({
  summarize: userProcedure
    .input(z.object({ text: z.string().min(1).max(10000) }))
    .mutation(async ({ input }) => {
      const response = await openai.chat.completions.create({
        model: 'gpt-4o',
        max_tokens: 1024,
        messages: [
          { role: 'system', content: SYSTEM_PROMPTS.summary },
          { role: 'user', content: input.text },
        ],
      })

      const content = response.choices[0]?.message?.content
      if (!content) throw new Error('Unexpected response')

      return {
        summary: content,
        usage: response.usage,
      }
    }),
})

export const aiRouter = router({ user: userRouter })
```

---

## Schema層

### `schema/chatMessage.ts`

```typescript
import { z } from 'zod'

export const ChatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1),
})

export const ChatConversationCreateSchema = z.object({
  title: z.string().optional(),
})

export const ChatSendSchema = z.object({
  conversationId: z.string(),
  message: z.string().min(1).max(10000),
})

export type ChatMessage = z.infer<typeof ChatMessageSchema>
export type ChatSendInput = z.infer<typeof ChatSendSchema>
```

---

## Repository層

### `server/repository/chatConversation.ts`

```typescript
import type { Prisma } from '@prisma/client'
import { prisma } from '~/prisma/prismaClient'
import type { PrismaTransactionClient } from '../lib/transaction'

export const chatConversationRepository = {
  async create(
    data: Prisma.ChatConversationCreateInput,
    tx: PrismaTransactionClient = prisma
  ) {
    return tx.chatConversation.create({ data })
  },

  async findByUserId(userId: string, tx: PrismaTransactionClient = prisma) {
    return tx.chatConversation.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        title: true,
        updatedAt: true,
        _count: { select: { messages: true } },
      },
    })
  },

  async findWithMessages(id: string, tx: PrismaTransactionClient = prisma) {
    return tx.chatConversation.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        messages: {
          orderBy: { createdAt: 'asc' },
          select: { id: true, role: true, content: true, createdAt: true },
        },
      },
    })
  },

  async addMessage(
    data: Prisma.ChatMessageCreateInput,
    tx: PrismaTransactionClient = prisma
  ) {
    return tx.chatMessage.create({ data })
  },
}
```

---

## フロントエンド - チャットUI

### `src/app/chat/ChatInterface.tsx`

```tsx
'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import {
  Stack, TextInput, Button, Paper, Text, ScrollArea, Group, Loader,
} from '@mantine/core'
import { IconSend } from '@tabler/icons-react'
import type { ChatMessage } from '~/schema/chatMessage'

type ChatInterfaceProps = {
  conversationId: string
  initialMessages?: ChatMessage[]
}

export const ChatInterface = ({
  conversationId,
  initialMessages = [],
}: ChatInterfaceProps) => {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages)
  const [input, setInput] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  // Auto scroll to bottom
  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    })
  }, [messages])

  const handleSend = useCallback(async () => {
    if (!input.trim() || isStreaming) return

    const userMessage: ChatMessage = { role: 'user', content: input }
    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setIsStreaming(true)

    // Prepare assistant message placeholder
    const assistantMessage: ChatMessage = { role: 'assistant', content: '' }
    setMessages((prev) => [...prev, assistantMessage])

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMessage].map(({ role, content }) => ({
            role,
            content,
          })),
        }),
      })

      if (!response.ok) throw new Error('Chat request failed')

      const reader = response.body?.getReader()
      if (!reader) throw new Error('No reader')

      const decoder = new TextDecoder()
      let accumulated = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value)
        const lines = chunk.split('\n').filter((line) => line.startsWith('data: '))

        for (const line of lines) {
          const data = JSON.parse(line.slice(6))
          if (data.done) break
          if (data.text) {
            accumulated += data.text
            setMessages((prev) => {
              const updated = [...prev]
              updated[updated.length - 1] = {
                role: 'assistant',
                content: accumulated,
              }
              return updated
            })
          }
        }
      }
    } catch {
      setMessages((prev) => {
        const updated = [...prev]
        updated[updated.length - 1] = {
          role: 'assistant',
          content: 'エラーが発生しました。もう一度お試しください。',
        }
        return updated
      })
    } finally {
      setIsStreaming(false)
    }
  }, [input, isStreaming, messages])

  return (
    <Stack h="100%">
      <ScrollArea flex={1} viewportRef={scrollRef}>
        <Stack gap="md" p="md">
          {messages.map((msg, i) => (
            <Paper
              key={i}
              p="sm"
              radius="md"
              bg={msg.role === 'user' ? 'blue.0' : 'gray.0'}
              ml={msg.role === 'user' ? 'auto' : 0}
              mr={msg.role === 'assistant' ? 'auto' : 0}
              maw="80%"
            >
              <Text size="sm" style={{ whiteSpace: 'pre-wrap' }}>
                {msg.content}
                {isStreaming && i === messages.length - 1 && msg.role === 'assistant' && (
                  <Loader size="xs" type="dots" ml={4} />
                )}
              </Text>
            </Paper>
          ))}
        </Stack>
      </ScrollArea>

      <Group p="md" pt={0}>
        <TextInput
          flex={1}
          placeholder="メッセージを入力..."
          value={input}
          onChange={(e) => setInput(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              handleSend()
            }
          }}
          disabled={isStreaming}
        />
        <Button
          onClick={handleSend}
          loading={isStreaming}
          leftSection={<IconSend size={16} />}
        >
          送信
        </Button>
      </Group>
    </Stack>
  )
}
```

---

## Prismaモデル例

```prisma
model ChatConversation {
  id        String         @id @default(cuid())
  title     String?
  userId    String
  user      User           @relation(fields: [userId], references: [id])
  messages  ChatMessage[]
  createdAt DateTime       @default(now())
  updatedAt DateTime       @updatedAt

  @@index([userId])
}

model ChatMessage {
  id             String           @id @default(cuid())
  role           String           // "user" | "assistant"
  content        String
  conversationId String
  conversation   ChatConversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)
  createdAt      DateTime         @default(now())

  @@index([conversationId])
}
```

---

## Native対応（React Native）

```tsx
// Native側ではfetchでSSEを処理
// expo-modules-core のEventSourceまたはreact-native-sse を使用
import EventSource from 'react-native-sse'

const es = new EventSource(`${API_URL}/api/chat`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  body: JSON.stringify({ messages }),
})

es.addEventListener('message', (event) => {
  const data = JSON.parse(event.data)
  if (data.text) {
    // UI更新
  }
})
```
