---
name: dev-feature-realtime
description: Ablyを使ったリアルタイムデータ同期・チャット機能を実装します。「リアルタイム更新を実装したい」「Ablyの使い方は？」「チャット機能を実装したい」「DM機能を作りたい」「同時編集を実装したい」「オンラインステータスを表示したい」といったリアルタイム・チャット機能開発に最適です。
---

# リアルタイム・チャット機能開発スキル

このスキルは、Ablyを使ったリアルタイムデータ同期・ユーザー間チャット機能を、このテンプレートのアーキテクチャに沿って実装します。

## いつ使用するか

### リアルタイム同期
- 「リアルタイム更新を実装したい」
- 「Ablyの使い方は？」
- 「ライブ更新を追加したい」
- 「データの自動更新を実装したい」
- 「オンラインステータスを表示したい」

### チャット機能
- 「チャット機能を実装したい」
- 「メッセージング機能を追加したい」
- 「DM機能を作りたい」
- 「チャットルームを作りたい」
- 「グループチャットを実装したい」

## 事前読み込みファイル

- `lib/ably/client.ts`
- `lib/ably/server.ts`
- `src/app/api/ably-auth/route.ts`
- `prisma/schema.prisma`
- `server/router/index.ts`

## サブエージェント体制

| フェーズ | 担当 | 役割 |
|---------|------|------|
| 設計 | planner | Ablyチャンネル設計・イベント設計 |
| 実装 | implementer | Pub/Sub・Presence・UI更新実装 |
| 品質チェック | checker | 型チェック・リンター |

---

## アーキテクチャ

```
[書き込み]
フロントエンド → tRPC mutation → Repository → DB更新
                                                ↓
[リアルタイム配信]                     Ably Pub/Sub (server publish)
                                                ↓
[受信]                               WebSocket → フロントエンド → UI更新
```

### Ably の3つの主要機能

| 機能 | 用途 | 使い所 |
|------|------|--------|
| **Pub/Sub** | チャンネルへのメッセージ配信・購読 | CRUD操作のリアルタイム反映、チャット |
| **Presence** | オンライン状態管理 | オンラインユーザー表示、入室/退室通知 |
| **History** | チャンネルの過去メッセージ取得 | 接続前のメッセージ復元、履歴表示 |

---

## Reference: 環境変数設定

```env
# .env
ABLY_API_KEY=your-ably-api-key   # Ably Dashboard > App > API Keys から取得
```

- `ABLY_API_KEY` はサーバーサイドでのみ使用（クライアントには公開しない）
- クライアントはトークン認証を使用して接続する

---

## Reference: Ablyクライアント設定

### `lib/ably/server.ts`（サーバー用）

```typescript
import Ably from 'ably'
import { env } from '~/util/env'

export const ablyServer = new Ably.Rest({ key: env.ABLY_API_KEY })
```

### `lib/ably/client.ts`（ブラウザ用）

```typescript
import Ably from 'ably'

let ablyClient: Ably.Realtime | null = null

export const getAblyClient = () => {
  if (ablyClient) return ablyClient

  ablyClient = new Ably.Realtime({
    authUrl: '/api/ably-auth',
    authMethod: 'GET',
  })

  return ablyClient
}
```

---

## Reference: トークン認証エンドポイント

### `src/app/api/ably-auth/route.ts`

```typescript
import { NextResponse } from 'next/server'
import { ablyServer } from '~/lib/ably/server'

export const GET = async () => {
  const tokenRequest = await ablyServer.auth.createTokenRequest({
    capability: { '*': ['subscribe', 'publish', 'presence'] },
  })
  return NextResponse.json(tokenRequest)
}
```

**ポイント**:
- 認証済みユーザーのみにトークンを発行する場合は、セッション検証を追加
- `capability` でチャンネルごとの権限を細かく制御可能
- `clientId` を設定するとPresence機能でユーザー識別が可能

### 認証付きトークン発行（推奨）

```typescript
import { NextResponse } from 'next/server'
import { createServerClient } from '~/lib/supabase/server'
import { ablyServer } from '~/lib/ably/server'

export const GET = async () => {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }

  const tokenRequest = await ablyServer.auth.createTokenRequest({
    clientId: user.id,
    capability: { '*': ['subscribe', 'publish', 'presence'] },
  })
  return NextResponse.json(tokenRequest)
}
```

---

## Reference: Pub/Subフック

### `src/hooks/useAblyChannel.ts`

```typescript
'use client'

import { useEffect, useRef, useCallback } from 'react'
import type Ably from 'ably'
import { getAblyClient } from '~/lib/ably/client'

type UseAblyChannelOptions<T> = {
  channelName: string
  eventName?: string
  onMessage?: (data: T, message: Ably.Message) => void
  enabled?: boolean
}

export const useAblyChannel = <T>({
  channelName,
  eventName,
  onMessage,
  enabled = true,
}: UseAblyChannelOptions<T>) => {
  const channelRef = useRef<Ably.RealtimeChannel | null>(null)

  useEffect(() => {
    if (!enabled) return

    const ably = getAblyClient()
    const channel = ably.channels.get(channelName)
    channelRef.current = channel

    const listener = (message: Ably.Message) => {
      onMessage?.(message.data as T, message)
    }

    if (eventName) {
      channel.subscribe(eventName, listener)
    } else {
      channel.subscribe(listener)
    }

    return () => {
      if (eventName) {
        channel.unsubscribe(eventName, listener)
      } else {
        channel.unsubscribe(listener)
      }
    }
  }, [channelName, eventName, enabled])

  const publish = useCallback(
    (event: string, data: T) => {
      channelRef.current?.publish(event, data)
    },
    []
  )

  return { publish, channel: channelRef.current }
}
```

---

## Reference: Presenceフック

### `src/hooks/useAblyPresence.ts`

```typescript
'use client'

import { useEffect, useRef, useState } from 'react'
import type Ably from 'ably'
import { getAblyClient } from '~/lib/ably/client'

type PresenceData = {
  id: string
  name: string
  avatarUrl?: string
  onlineAt: string
}

type UseAblyPresenceOptions = {
  channelName: string
  user: { id: string; name: string; avatarUrl?: string }
  enabled?: boolean
}

export const useAblyPresence = ({
  channelName,
  user,
  enabled = true,
}: UseAblyPresenceOptions) => {
  const [onlineUsers, setOnlineUsers] = useState<PresenceData[]>([])
  const channelRef = useRef<Ably.RealtimeChannel | null>(null)

  useEffect(() => {
    if (!enabled) return

    const ably = getAblyClient()
    const channel = ably.channels.get(channelName)
    channelRef.current = channel

    const syncPresence = async () => {
      const members = await channel.presence.get()
      const users = members.map(
        (m) => m.data as PresenceData
      )
      setOnlineUsers(users)
    }

    const onPresenceChange = () => {
      syncPresence()
    }

    channel.presence.subscribe('enter', onPresenceChange)
    channel.presence.subscribe('leave', onPresenceChange)
    channel.presence.subscribe('update', onPresenceChange)

    channel.presence.enter({
      id: user.id,
      name: user.name,
      avatarUrl: user.avatarUrl,
      onlineAt: new Date().toISOString(),
    })

    syncPresence()

    return () => {
      channel.presence.unsubscribe()
      channel.presence.leave()
    }
  }, [channelName, user.id, enabled])

  return { onlineUsers }
}
```

---

## Reference: サーバーサイドからのメッセージ配信

### tRPC routerからAblyでPublish

```typescript
// server/router/post.ts
import { ablyServer } from '~/lib/ably/server'

export const postRouter = router({
  create: userProcedure
    .input(createPostSchema)
    .mutation(async ({ ctx, input }) => {
      const post = await postRepository.createPost({
        ...input,
        authorId: ctx.user.id,
      })

      // Ablyチャンネルにリアルタイム通知を配信
      await ablyServer.channels
        .get('posts')
        .publish('created', {
          id: post.id,
          title: post.title,
        })

      return post
    }),
})
```

---

## Reference: 実装パターン - リアルタイム一覧更新

### `src/app/posts/PostListRealtime.tsx`

```tsx
'use client'

import { useCallback } from 'react'
import { clientApi } from '~/lib/trpc/client-api'
import { useAblyChannel } from '~/hooks/useAblyChannel'

export const PostListRealtime = () => {
  const { data: posts, refetch } = clientApi.post.public.list.useQuery()

  // Ablyチャンネルでサーバーからの通知を受信してrefetch
  useAblyChannel<{ id: string }>({
    channelName: 'posts',
    onMessage: useCallback(() => refetch(), [refetch]),
  })

  return (
    <div>
      {posts?.map((post) => (
        <div key={post.id}>{post.title}</div>
      ))}
    </div>
  )
}
```

---

## Reference: 実装パターン - タイピングインジケーター

```tsx
'use client'

import { useState } from 'react'
import { Text } from '@mantine/core'
import { useAblyChannel } from '~/hooks/useAblyChannel'

type TypingPayload = {
  userId: string
  userName: string
  isTyping: boolean
}

export const TypingIndicator = ({ roomId }: { roomId: string }) => {
  const [typingUsers, setTypingUsers] = useState<
    Map<string, string>
  >(new Map())

  const { publish } = useAblyChannel<TypingPayload>({
    channelName: `room-${roomId}`,
    eventName: 'typing',
    onMessage: (payload) => {
      setTypingUsers((prev) => {
        const next = new Map(prev)
        if (payload.isTyping) {
          next.set(payload.userId, payload.userName)
        } else {
          next.delete(payload.userId)
        }
        return next
      })
    },
  })

  const names = Array.from(typingUsers.values())

  return names.length > 0 ? (
    <Text size="xs" c="dimmed" fs="italic">
      {names.join(', ')}が入力中...
    </Text>
  ) : null
}
```

---

## Reference: 実装パターン - オンラインユーザー

```tsx
'use client'

import { Avatar, Group, Tooltip } from '@mantine/core'
import { useAblyPresence } from '~/hooks/useAblyPresence'

export const OnlineUsers = ({
  channelName,
  currentUser,
}: {
  channelName: string
  currentUser: {
    id: string
    name: string
    avatarUrl?: string
  }
}) => {
  const { onlineUsers } = useAblyPresence({
    channelName,
    user: currentUser,
  })

  return (
    <Group gap="xs">
      {onlineUsers.map((user) => (
        <Tooltip key={user.id} label={user.name}>
          <Avatar
            src={user.avatarUrl}
            size="sm"
            radius="xl"
          >
            {user.name[0]}
          </Avatar>
        </Tooltip>
      ))}
    </Group>
  )
}
```

---

## Reference: React Native対応

### `native/lib/ably.ts`

```typescript
import Ably from 'ably'
import { getApiBaseUrl } from './api'

let ablyClient: Ably.Realtime | null = null

export const getAblyClient = () => {
  if (ablyClient) return ablyClient

  ablyClient = new Ably.Realtime({
    authUrl: `${getApiBaseUrl()}/api/ably-auth`,
    authMethod: 'GET',
  })

  return ablyClient
}
```

**ポイント**:
- `ably` パッケージはReact Nativeでもそのまま動作する
- `authUrl` にはフルURLを指定（Nativeでは相対パスが使えない）
- 認証トークンの受け渡しが必要な場合は `authHeaders` でヘッダーを追加

---

## チャット機能リファレンス

ユーザー間チャット（DM・グループチャット）を実装する場合は、以下のリファレンスを参照してください。
AIチャット（LLM応答）は `dev-feature-ai-chat` スキルを使用してください。

| ファイル | 内容 |
|---------|------|
| [`references/chat-implementation.md`](references/chat-implementation.md) | Prismaモデル、Schema層、Repository層、Router層 |
| [`references/chat-components.md`](references/chat-components.md) | チャットルーム一覧、メッセージバブル、メッセージ入力、Native対応 |

---

## 実装チェックリスト

### 共通（Ablyセットアップ）
- [ ] `ably` パッケージをインストール（`bun add ably`）
- [ ] 環境変数 `ABLY_API_KEY` を設定
- [ ] `lib/ably/server.ts` サーバー用クライアント作成
- [ ] `lib/ably/client.ts` ブラウザ用クライアント作成
- [ ] `src/app/api/ably-auth/route.ts` トークン認証エンドポイント作成
- [ ] `useAblyChannel` フック作成
- [ ] `useAblyPresence` フック作成（必要時）

### リアルタイム同期
- [ ] tRPC routerからのサーバーサイドPublish実装
- [ ] 対象コンポーネントでリアルタイム更新を実装
- [ ] 複数ブラウザでの同期動作確認

### チャット機能（必要時）
- [ ] Prisma ChatRoom/ChatRoomMember/ChatMessageモデル追加・マイグレーション
- [ ] Schema/Repository/Router層実装
- [ ] サーバーサイドAbly publish実装（sendMessage mutation内）
- [ ] ChatRoomList/ChatRoom/ChatInput コンポーネント作成
- [ ] Presence（オンライン状態・タイピング）動作確認

### 品質
- [ ] 型チェック・リンター通過
- [ ] チャンネルunsubscribe・presence leaveの確認（メモリリーク防止）
