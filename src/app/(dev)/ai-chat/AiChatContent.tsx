'use client'

import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport, type UIMessage } from 'ai'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Box,
  Button,
  Group,
  Paper,
  ScrollArea,
  Stack,
  Text,
  TextInput,
  Title
} from '@mantine/core'

const transport = new DefaultChatTransport({
  api: '/api/ai-chat'
})

const getMessageText = (message: UIMessage) =>
  message.parts
    .filter(
      (part): part is { type: 'text'; text: string } => part.type === 'text'
    )
    .map((part) => part.text)
    .join('')

export const AiChatContent = () => {
  const { messages, sendMessage, status, error } = useChat({ transport })

  const [input, setInput] = useState('')
  const scrollAreaRef = useRef<HTMLDivElement>(null)

  const isLoading = useMemo(
    () => status === 'submitted' || status === 'streaming',
    [status]
  )

  // auto scroll to bottom
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollArea = scrollAreaRef.current.querySelector(
        '[data-radix-scroll-area-viewport],' + ' .mantine-ScrollArea-viewport'
      )
      if (scrollArea) {
        scrollArea.scrollTop = scrollArea.scrollHeight
      }
    }
  }, [messages])

  const onSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault()
      if (!input.trim()) return
      sendMessage({ text: input })
      setInput('')
    },
    [input, sendMessage]
  )

  const onInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setInput(e.currentTarget.value)
    },
    []
  )

  const hasMessages = useMemo(() => messages.length > 0, [messages.length])

  return (
    <Box p="md" maw={800} mx="auto">
      <Title order={2} mb="md">
        AI Chat
      </Title>

      <Paper withBorder p="md" mb="md">
        <ScrollArea h={500} ref={scrollAreaRef}>
          <Stack gap="sm">
            {!hasMessages && (
              <Text c="dimmed" ta="center" py="xl">
                メッセージを入力してください
              </Text>
            )}
            {messages.map((message) => (
              <Paper
                key={message.id}
                p="sm"
                bg={message.role === 'user' ? 'blue.0' : 'gray.0'}
                radius="md"
              >
                <Text size="xs" c="dimmed" mb={4}>
                  {message.role === 'user' ? 'あなた' : 'AI'}
                </Text>
                <Text size="sm" style={{ whiteSpace: 'pre-wrap' }}>
                  {getMessageText(message)}
                </Text>
              </Paper>
            ))}
            {isLoading && (
              <Text c="dimmed" size="sm">
                回答を生成中...
              </Text>
            )}
            {error && (
              <Text c="red" size="sm">
                エラーが発生しました: {error.message}
              </Text>
            )}
          </Stack>
        </ScrollArea>
      </Paper>

      <form onSubmit={onSubmit}>
        <Group>
          <TextInput
            flex={1}
            placeholder="メッセージを入力..."
            value={input}
            onChange={onInputChange}
            disabled={isLoading}
          />
          <Button type="submit" loading={isLoading}>
            送信
          </Button>
        </Group>
      </form>
    </Box>
  )
}
