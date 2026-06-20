'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import {
  Box,
  Paper,
  TextInput,
  Button,
  Stack,
  Text,
  Group,
  Avatar,
  ScrollArea,
  Card,
  Loader,
  Alert,
  Container,
  Badge,
  Code,
  Title,
  List
} from '@mantine/core'
import { IconSend, IconAlertCircle, IconInfoCircle } from '@tabler/icons-react'
import { clientApi } from '~/lib/trpc/client-api'
import { showNotification } from '@mantine/notifications'
import { useAblyChat, type ChatMessage } from './useAblyChat'
import { chatMessageSchema, type ChatMessageInput } from '~/schema/chatMessage'
import { z } from 'zod'

export function ChatContent() {
  const [formData, setFormData] = useState<ChatMessageInput>({
    userName: '',
    message: ''
  })
  const [errors, setErrors] = useState<
    Partial<Record<keyof ChatMessageInput, string>>
  >({})
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isNameSet, setIsNameSet] = useState(false)
  const scrollAreaRef = useRef<HTMLDivElement>(null)

  // スクロール関数
  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      if (scrollAreaRef.current) {
        const scrollArea = scrollAreaRef.current.querySelector(
          '[data-radix-scroll-area-viewport]'
        )
        if (scrollArea) {
          scrollArea.scrollTop = scrollArea.scrollHeight
        }
      }
    }, 100)
  }, [])

  // フォームバリデーション関数
  const validateForm = (data: ChatMessageInput) => {
    try {
      chatMessageSchema.parse(data)
      setErrors({})
      return true
    } catch (error) {
      if (error instanceof z.ZodError) {
        const formErrors: Partial<Record<keyof ChatMessageInput, string>> = {}
        for (const issue of error.issues) {
          const key = issue.path[0]
          if (key === 'userName' || key === 'message') {
            formErrors[key] = issue.message
          }
        }
        setErrors(formErrors)
      }
      return false
    }
  }

  // 入力変更ハンドラー
  const handleInputChange = (field: keyof ChatMessageInput, value: string) => {
    const newFormData = { ...formData, [field]: value }
    setFormData(newFormData)

    // リアルタイムバリデーション（エラーがある場合のみ）
    if (errors[field]) {
      try {
        // 特定フィールドのバリデーション
        if (field === 'userName') {
          chatMessageSchema.shape.userName.parse(value)
        } else if (field === 'message') {
          chatMessageSchema.shape.message.parse(value)
        }
        setErrors((prev) => ({ ...prev, [field]: undefined }))
      } catch (error) {
        if (error instanceof z.ZodError) {
          setErrors((prev) => ({
            ...prev,
            [field]: error.issues[0]?.message
          }))
        }
      }
    }
  }

  // Ablyチャット接続
  const { isConnected, sendMessage: sendAblyMessage } = useAblyChat({
    roomName: 'chat-room',
    userName: formData.userName,
    enabled: isNameSet,
    onMessage: (newMessage) => {
      setMessages((prev) => {
        const exists = prev.some((msg) => msg.id === newMessage.id)
        if (!exists) {
          scrollToBottom()
          return [...prev, newMessage]
        }
        return prev
      })
    }
  })

  const { data: initialMessages, isLoading } =
    clientApi.dev.chat.list.useQuery()

  const sendMutation = clientApi.dev.chat.send.useMutation({
    onSuccess: async (data) => {
      setFormData((prev) => ({ ...prev, message: '' }))
      setErrors({})
      // Ably経由でメッセージを送信
      try {
        await sendAblyMessage(data)
      } catch {
        // エラーは hook 内で処理される
      }
      // ローカルにも追加（自分のメッセージ）
      setMessages((prev) => {
        const exists = prev.some((msg) => msg.id === data.id)
        if (!exists) {
          return [...prev, data]
        }
        return prev
      })
      scrollToBottom()
    },
    onError: (error) => {
      const fieldErrors = error.data?.zodError?.fieldErrors as
        | Partial<Record<keyof ChatMessageInput, string[]>>
        | undefined
      if (fieldErrors) {
        setErrors({
          userName: fieldErrors.userName?.[0],
          message: fieldErrors.message?.[0]
        })
      } else {
        showNotification({
          title: 'エラー',
          message: error.message || 'メッセージの送信に失敗しました',
          color: 'red'
        })
      }
    }
  })

  // 初期メッセージをセット
  useEffect(() => {
    if (initialMessages) {
      setMessages(initialMessages)
      scrollToBottom()
    }
  }, [initialMessages, scrollToBottom])

  const handleSetName = () => {
    const userNameData = { userName: formData.userName.trim(), message: '' }
    if (validateForm(userNameData) && formData.userName.trim()) {
      setIsNameSet(true)
      localStorage.setItem('chatUserName', formData.userName)
    }
  }

  const handleSend = async () => {
    if (
      !validateForm(formData) ||
      !formData.message.trim() ||
      !formData.userName.trim()
    )
      return

    await sendMutation.mutateAsync({
      userName: formData.userName,
      message: formData.message.trim()
    })
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (isNameSet) {
        handleSend()
      } else {
        handleSetName()
      }
    }
  }

  const formatTime = (date: Date | string) => {
    const d = typeof date === 'string' ? new Date(date) : date
    return d.toLocaleTimeString('ja-JP', {
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (!isNameSet) {
    return (
      <Container size="md" py="xl">
        <Stack gap="xl">
          <Card shadow="sm" padding="lg" radius="md" withBorder>
            <Stack gap="md">
              <Text size="lg" fw={500}>
                チャットに参加
              </Text>
              <TextInput
                label="表示名を入力してください"
                placeholder="名前を入力..."
                value={formData.userName}
                onChange={(e) =>
                  handleInputChange('userName', e.currentTarget.value)
                }
                onKeyDown={handleKeyPress}
                maxLength={50}
                error={errors.userName}
              />
              <Button
                onClick={handleSetName}
                disabled={!formData.userName.trim()}
              >
                チャットに参加する
              </Button>
            </Stack>
          </Card>

          <Alert
            icon={<IconInfoCircle size={20} />}
            title="Ablyリアルタイムチャットについて"
            color="blue"
            variant="light"
          >
            <Stack gap="sm">
              <Text size="sm">
                このチャットはAbly
                Spacesを使用したリアルタイム通信を実装しています。
              </Text>

              <Title order={6}>セットアップ方法：</Title>

              <List size="sm" spacing="xs">
                <List.Item>
                  <Text span fw={500}>
                    1. Ablyアカウントを作成
                  </Text>
                  <Text size="xs" c="dimmed">
                    <a
                      href="https://ably.com"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      ably.com
                    </a>{' '}
                    でアカウントを作成
                  </Text>
                </List.Item>

                <List.Item>
                  <Text span fw={500}>
                    2. APIキーを取得
                  </Text>
                  <Text size="xs" c="dimmed">
                    ダッシュボードから新しいアプリを作成し、APIキーをコピー
                  </Text>
                </List.Item>

                <List.Item>
                  <Text span fw={500}>
                    3. 環境変数を設定
                  </Text>
                  <Code block mt="xs" mb="xs">
                    ABLY_API_KEY=your_api_key_here
                  </Code>
                </List.Item>

                <List.Item>
                  <Text span fw={500}>
                    4. 必要なパッケージ
                  </Text>
                  <Code block mt="xs" mb="xs">
                    bun add ably @ably/spaces
                  </Code>
                </List.Item>
              </List>

              <Text size="xs" c="dimmed" mt="sm">
                現在はデモ用のAPIキーを使用しています。本番環境では独自のAPIキーを設定してください。
              </Text>
            </Stack>
          </Alert>
        </Stack>
      </Container>
    )
  }

  if (isLoading) {
    return (
      <Box p="xl" ta="center">
        <Loader />
      </Box>
    )
  }

  return (
    <Stack h="calc(100vh - 120px)" gap={0}>
      <Paper p="md" withBorder radius={0}>
        <Group justify="space-between">
          <Text size="lg" fw={500}>
            リアルタイムチャット
          </Text>
          <Group gap="xs">
            <Text size="sm" c="dimmed">
              ユーザー名: {formData.userName}
            </Text>
            <Badge
              color={isConnected ? 'green' : 'red'}
              size="sm"
              variant="dot"
            >
              {isConnected ? '接続中' : '未接続'}
            </Badge>
          </Group>
        </Group>
      </Paper>

      <ScrollArea
        flex={1}
        p="md"
        ref={scrollAreaRef}
        styles={{
          viewport: {
            paddingBottom: 16
          }
        }}
      >
        <Stack gap="sm">
          {messages.length === 0 ? (
            <Alert
              icon={<IconAlertCircle size={16} />}
              title="メッセージがありません"
              color="gray"
            >
              最初のメッセージを送信してみましょう！
            </Alert>
          ) : (
            messages.map((msg) => {
              const isOwnMessage = msg.userName === formData.userName
              return (
                <Group
                  key={msg.id}
                  gap="sm"
                  align="flex-start"
                  justify={isOwnMessage ? 'flex-end' : 'flex-start'}
                >
                  {!isOwnMessage && (
                    <Avatar radius="xl" size="sm">
                      {msg.userName[0].toUpperCase()}
                    </Avatar>
                  )}
                  <Paper
                    p="xs"
                    radius="md"
                    withBorder
                    maw="70%"
                    bg={isOwnMessage ? 'blue.0' : undefined}
                  >
                    <Stack gap={4}>
                      {!isOwnMessage && (
                        <Text size="xs" fw={500} c="dimmed">
                          {msg.userName}
                        </Text>
                      )}
                      <Text size="sm">{msg.message}</Text>
                      <Text size="xs" c="dimmed">
                        {formatTime(msg.createdAt)}
                      </Text>
                    </Stack>
                  </Paper>
                  {isOwnMessage && (
                    <Avatar radius="xl" size="sm" color="blue">
                      {msg.userName[0].toUpperCase()}
                    </Avatar>
                  )}
                </Group>
              )
            })
          )}
        </Stack>
      </ScrollArea>

      <Paper p="md" withBorder radius={0}>
        <Group gap="sm">
          <TextInput
            flex={1}
            placeholder="メッセージを入力..."
            value={formData.message}
            onChange={(e) =>
              handleInputChange('message', e.currentTarget.value)
            }
            onKeyDown={handleKeyPress}
            maxLength={1000}
            disabled={sendMutation.isPending || !isConnected}
            error={errors.message}
          />
          <Button
            leftSection={<IconSend size={16} />}
            onClick={handleSend}
            disabled={
              !formData.message.trim() || sendMutation.isPending || !isConnected
            }
            loading={sendMutation.isPending}
          >
            送信
          </Button>
        </Group>
        {!isConnected && (
          <Alert color="yellow" mt="xs" variant="light">
            <Text size="xs">リアルタイム接続を確立中...</Text>
          </Alert>
        )}
      </Paper>
    </Stack>
  )
}
