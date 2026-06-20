# チャットコンポーネントリファレンス (Frontend)

## チャットルーム一覧

### `src/app/chat/ChatRoomList.tsx`

```tsx
'use client'

import { Stack, Paper, Text, Group, Avatar, Badge } from '@mantine/core'
import { clientApi } from '~/lib/trpc/client-api'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import 'dayjs/locale/ja'

dayjs.extend(relativeTime)
dayjs.locale('ja')

type ChatRoomListProps = {
  selectedRoomId?: string
  onSelectRoom: (roomId: string) => void
}

export const ChatRoomList = ({
  selectedRoomId,
  onSelectRoom,
}: ChatRoomListProps) => {
  const { data: rooms } = clientApi.chat.user.listRooms.useQuery()

  return (
    <Stack gap="xs">
      {rooms?.map((room) => {
        const lastMessage = room.messages[0]
        return (
          <Paper
            key={room.id}
            p="sm"
            radius="md"
            withBorder
            bg={
              selectedRoomId === room.id
                ? 'blue.0'
                : undefined
            }
            style={{ cursor: 'pointer' }}
            onClick={() => onSelectRoom(room.id)}
          >
            <Group justify="space-between">
              <Group gap="sm">
                <Avatar radius="xl" size="md">
                  {(room.name ?? room.members[0]?.user.name ?? '?')[0]}
                </Avatar>
                <div>
                  <Text size="sm" fw={500}>
                    {room.name ??
                      room.members
                        .map((m) => m.user.name)
                        .join(', ')}
                  </Text>
                  {lastMessage && (
                    <Text size="xs" c="dimmed" lineClamp={1}>
                      {lastMessage.sender.name}:{' '}
                      {lastMessage.content}
                    </Text>
                  )}
                </div>
              </Group>
              <Stack gap={4} align="flex-end">
                {lastMessage && (
                  <Text size="xs" c="dimmed">
                    {dayjs(lastMessage.createdAt).fromNow()}
                  </Text>
                )}
              </Stack>
            </Group>
          </Paper>
        )
      })}
    </Stack>
  )
}
```

## チャットルーム

### `src/app/chat/ChatRoom.tsx`

```tsx
'use client'

import { useEffect, useRef, useCallback, useState } from 'react'
import { Stack, ScrollArea } from '@mantine/core'
import { useChannel, usePresence } from 'ably/react'
import { clientApi } from '~/lib/trpc/client-api'
import { ChatMessageItem } from './ChatMessageItem'
import { ChatInput } from './ChatInput'

type RealtimeMessage = {
  id: string
  senderId: string
  senderName: string
  content: string
  createdAt: string
}

type ChatRoomProps = {
  roomId: string
  currentUserId: string
}

export const ChatRoom = ({
  roomId,
  currentUserId,
}: ChatRoomProps) => {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [realtimeMessages, setRealtimeMessages] = useState<
    RealtimeMessage[]
  >([])

  // Fetch message history
  const { data: history } =
    clientApi.chat.user.getMessages.useQuery({
      roomId,
      limit: 50,
    })

  // Mark as read
  const markAsRead = clientApi.chat.user.markAsRead.useMutation()
  useEffect(() => {
    markAsRead.mutate({ roomId })
  }, [roomId])

  // Ably channel subscription
  useChannel(`chat:${roomId}`, 'message', (message) => {
    const data = message.data as RealtimeMessage
    // Skip own messages (already shown optimistically)
    if (data.senderId === currentUserId) return
    setRealtimeMessages((prev) => [...prev, data])
  })

  // Ably presence for typing indicator
  const { presenceData } = usePresence<{
    isTyping: boolean
    userName: string
  }>(`chat:${roomId}`, { isTyping: false, userName: '' })

  const typingUsers = presenceData
    .filter(
      (p) =>
        p.data?.isTyping &&
        p.clientId !== currentUserId
    )
    .map((p) => p.data?.userName ?? 'Unknown')

  // Auto scroll
  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    })
  }, [history, realtimeMessages])

  // Merge history + realtime messages
  const allMessages = [
    ...(history?.items ?? []).map((m) => ({
      id: m.id,
      senderId: m.senderId,
      senderName: m.sender.name ?? '',
      content: m.content,
      createdAt: m.createdAt.toString(),
    })),
    ...realtimeMessages,
  ]

  return (
    <Stack h="100%" gap={0}>
      <ScrollArea flex={1} viewportRef={scrollRef}>
        <Stack gap="xs" p="md">
          {allMessages.map((msg) => (
            <ChatMessageItem
              key={msg.id}
              message={msg}
              isOwn={msg.senderId === currentUserId}
            />
          ))}
        </Stack>
      </ScrollArea>

      <ChatInput
        roomId={roomId}
        currentUserId={currentUserId}
        typingUsers={typingUsers}
      />
    </Stack>
  )
}
```

## メッセージバブル

### `src/app/chat/ChatMessageItem.tsx`

```tsx
import { Paper, Text, Group } from '@mantine/core'
import dayjs from 'dayjs'

type ChatMessageItemProps = {
  message: {
    id: string
    senderName: string
    content: string
    createdAt: string
  }
  isOwn: boolean
}

export const ChatMessageItem = ({
  message,
  isOwn,
}: ChatMessageItemProps) => {
  return (
    <Paper
      p="sm"
      radius="md"
      bg={isOwn ? 'blue.0' : 'gray.0'}
      ml={isOwn ? 'auto' : 0}
      mr={isOwn ? 0 : 'auto'}
      maw="75%"
    >
      {!isOwn && (
        <Text size="xs" c="dimmed" mb={2}>
          {message.senderName}
        </Text>
      )}
      <Text size="sm" style={{ whiteSpace: 'pre-wrap' }}>
        {message.content}
      </Text>
      <Text size="xs" c="dimmed" ta="right" mt={2}>
        {dayjs(message.createdAt).format('HH:mm')}
      </Text>
    </Paper>
  )
}
```

## メッセージ入力

### `src/app/chat/ChatInput.tsx`

```tsx
'use client'

import { useState, useCallback, useRef } from 'react'
import {
  Group,
  TextInput,
  ActionIcon,
  Text,
} from '@mantine/core'
import { IconSend } from '@tabler/icons-react'
import { usePresence } from 'ably/react'
import { clientApi } from '~/lib/trpc/client-api'

type ChatInputProps = {
  roomId: string
  currentUserId: string
  typingUsers: string[]
}

export const ChatInput = ({
  roomId,
  currentUserId,
  typingUsers,
}: ChatInputProps) => {
  const [input, setInput] = useState('')
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout>>()

  const sendMessage =
    clientApi.chat.user.sendMessage.useMutation()

  // Presence for typing indicator
  const { updateStatus } = usePresence<{
    isTyping: boolean
    userName: string
  }>(`chat:${roomId}`, {
    isTyping: false,
    userName: '',
  })

  const handleTyping = useCallback(() => {
    updateStatus({ isTyping: true, userName: '' })

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }
    typingTimeoutRef.current = setTimeout(() => {
      updateStatus({ isTyping: false, userName: '' })
    }, 2000)
  }, [updateStatus])

  const handleSend = useCallback(() => {
    if (!input.trim()) return

    sendMessage.mutate({
      roomId,
      content: input.trim(),
    })
    setInput('')
    updateStatus({ isTyping: false, userName: '' })
  }, [input, roomId, sendMessage, updateStatus])

  return (
    <div>
      {typingUsers.length > 0 && (
        <Text size="xs" c="dimmed" fs="italic" px="md">
          {typingUsers.join(', ')}が入力中...
        </Text>
      )}
      <Group p="md" pt="xs">
        <TextInput
          flex={1}
          placeholder="メッセージを入力..."
          value={input}
          onChange={(e) => {
            setInput(e.currentTarget.value)
            handleTyping()
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              handleSend()
            }
          }}
          disabled={sendMessage.isPending}
        />
        <ActionIcon
          size="lg"
          variant="filled"
          onClick={handleSend}
          loading={sendMessage.isPending}
          disabled={!input.trim()}
        >
          <IconSend size={16} />
        </ActionIcon>
      </Group>
    </div>
  )
}
```

## Native対応（React Native）

```tsx
// Native側ではably パッケージをそのまま使用可能
import Ably from 'ably'

// Token auth with your API endpoint
const ably = new Ably.Realtime({
  authUrl: `${API_URL}/api/ably-auth`,
  authMethod: 'GET',
  authHeaders: {
    Authorization: `Bearer ${token}`,
  },
})

// Channel subscription
const channel = ably.channels.get(`chat:${roomId}`)
channel.subscribe('message', (message) => {
  const data = message.data
  // UI更新
})

// Presence
channel.presence.enter({ isTyping: false, userName })
channel.presence.subscribe('update', (member) => {
  // タイピング状態更新
})

// Cleanup
channel.unsubscribe()
channel.presence.leave()
ably.close()
```
