# Web通知 リファレンス実装

アプリ内通知（Web）の実装コード集です。

---

## Prismaモデル

### Notification / PushToken

```prisma
model Notification {
  id        String           @id @default(cuid())
  userId    String
  user      User             @relation(fields: [userId], references: [id])
  type      String           // "info", "warning", "success", "error"
  title     String
  body      String
  link      String?          // タップ時の遷移先URL
  isRead    Boolean          @default(false)
  createdAt DateTime         @default(now())

  @@index([userId, isRead])
  @@index([userId, createdAt])
}

model PushToken {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id])
  token     String   @unique  // Expo Push Token
  platform  String   // "ios", "android"
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([userId])
}
```

---

## Schema層

### `schema/notification.ts`

```typescript
import { z } from 'zod'

export const NotificationTypeSchema = z.enum([
  'info',
  'warning',
  'success',
  'error',
])

export const NotificationCreateSchema = z.object({
  userId: z.string(),
  type: NotificationTypeSchema,
  title: z.string().min(1).max(200),
  body: z.string().min(1).max(1000),
  link: z.string().optional(),
})

export const NotificationMarkReadSchema = z.object({
  ids: z.array(z.string()),
})

export const PushTokenRegisterSchema = z.object({
  token: z.string().min(1),
  platform: z.enum(['ios', 'android']),
})

export type NotificationType = z.infer<typeof NotificationTypeSchema>
export type NotificationCreateInput = z.infer<typeof NotificationCreateSchema>
```

---

## Repository層

### `server/repository/notification.ts`

```typescript
import type { Prisma } from '@prisma/client'
import { prisma } from '~/prisma/prismaClient'
import type { PrismaTransactionClient } from '../lib/transaction'

export const notificationRepository = {
  async create(
    data: Prisma.NotificationCreateInput,
    tx: PrismaTransactionClient = prisma
  ) {
    return tx.notification.create({ data })
  },

  async createMany(
    data: Prisma.NotificationCreateManyInput[],
    tx: PrismaTransactionClient = prisma
  ) {
    return tx.notification.createMany({ data })
  },

  async findByUserId(
    userId: string,
    limit = 50,
    tx: PrismaTransactionClient = prisma
  ) {
    return tx.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    })
  },

  async countUnread(userId: string, tx: PrismaTransactionClient = prisma) {
    return tx.notification.count({
      where: { userId, isRead: false },
    })
  },

  async markAsRead(
    ids: string[],
    userId: string,
    tx: PrismaTransactionClient = prisma
  ) {
    return tx.notification.updateMany({
      where: { id: { in: ids }, userId },
      data: { isRead: true },
    })
  },

  async markAllAsRead(userId: string, tx: PrismaTransactionClient = prisma) {
    return tx.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    })
  },
}
```

### `server/repository/pushToken.ts`

```typescript
import type { Prisma } from '@prisma/client'
import { prisma } from '~/prisma/prismaClient'
import type { PrismaTransactionClient } from '../lib/transaction'

export const pushTokenRepository = {
  async upsert(
    userId: string,
    token: string,
    platform: string,
    tx: PrismaTransactionClient = prisma
  ) {
    return tx.pushToken.upsert({
      where: { token },
      create: { userId, token, platform },
      update: { userId, platform, updatedAt: new Date() },
    })
  },

  async findByUserId(userId: string, tx: PrismaTransactionClient = prisma) {
    return tx.pushToken.findMany({ where: { userId } })
  },

  async findByUserIds(userIds: string[], tx: PrismaTransactionClient = prisma) {
    return tx.pushToken.findMany({
      where: { userId: { in: userIds } },
    })
  },

  async delete(token: string, tx: PrismaTransactionClient = prisma) {
    return tx.pushToken.delete({ where: { token } })
  },
}
```

---

## Router層

### `server/router/notification.ts`

```typescript
import { z } from 'zod'
import { router } from '~/lib/trpc/trpc'
import { userProcedure } from '../middleware'
import {
  NotificationMarkReadSchema,
  PushTokenRegisterSchema,
} from '~/schema/notification'
import { notificationRepository } from '../repository/notification'
import { pushTokenRepository } from '../repository/pushToken'
import type { inferProcedureOutput } from '@trpc/server'

const userRouter = router({
  list: userProcedure.query(async ({ ctx: { userId } }) => {
    return notificationRepository.findByUserId(userId)
  }),

  unreadCount: userProcedure.query(async ({ ctx: { userId } }) => {
    return notificationRepository.countUnread(userId)
  }),

  markAsRead: userProcedure
    .input(NotificationMarkReadSchema)
    .mutation(async ({ input, ctx: { userId } }) => {
      return notificationRepository.markAsRead(input.ids, userId)
    }),

  markAllAsRead: userProcedure.mutation(async ({ ctx: { userId } }) => {
    return notificationRepository.markAllAsRead(userId)
  }),

  registerPushToken: userProcedure
    .input(PushTokenRegisterSchema)
    .mutation(async ({ input, ctx: { userId } }) => {
      return pushTokenRepository.upsert(userId, input.token, input.platform)
    }),
})

export const notificationRouter = router({ user: userRouter })

export type NotificationListOutput = inferProcedureOutput<
  typeof notificationRouter.user.list
>
```

---

## フロントエンド - 通知ベルコンポーネント

### `src/components/NotificationBell.tsx`

```tsx
'use client'

import { useState, useCallback } from 'react'
import {
  ActionIcon, Indicator, Popover, Stack, Text, Group,
  Badge, Button, ScrollArea, Paper,
} from '@mantine/core'
import { IconBell } from '@tabler/icons-react'
import { clientApi } from '~/lib/trpc/client-api'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import 'dayjs/locale/ja'

dayjs.extend(relativeTime)
dayjs.locale('ja')

export const NotificationBell = () => {
  const [opened, setOpened] = useState(false)
  const { data: unreadCount = 0 } = clientApi.notification.user.unreadCount.useQuery(
    undefined,
    { refetchInterval: 30000 } // 30秒ごとにポーリング
  )
  const { data: notifications = [], refetch } =
    clientApi.notification.user.list.useQuery(undefined, { enabled: opened })
  const markAllMutation = clientApi.notification.user.markAllAsRead.useMutation()

  const handleMarkAllRead = useCallback(async () => {
    await markAllMutation.mutateAsync()
    refetch()
  }, [markAllMutation, refetch])

  return (
    <Popover opened={opened} onChange={setOpened} width={360} position="bottom-end">
      <Popover.Target>
        <Indicator
          disabled={unreadCount === 0}
          label={unreadCount > 99 ? '99+' : unreadCount}
          size={16}
          color="red"
        >
          <ActionIcon variant="subtle" onClick={() => setOpened((v) => !v)}>
            <IconBell size={20} />
          </ActionIcon>
        </Indicator>
      </Popover.Target>

      <Popover.Dropdown p={0}>
        <Group justify="space-between" p="sm" pb={0}>
          <Text fw={600} size="sm">通知</Text>
          {unreadCount > 0 && (
            <Button
              variant="subtle"
              size="xs"
              onClick={handleMarkAllRead}
            >
              すべて既読
            </Button>
          )}
        </Group>

        <ScrollArea h={400}>
          <Stack gap={0} p="xs">
            {notifications.length === 0 ? (
              <Text size="sm" c="dimmed" ta="center" py="xl">
                通知はありません
              </Text>
            ) : (
              notifications.map((n) => (
                <Paper
                  key={n.id}
                  p="sm"
                  bg={n.isRead ? undefined : 'blue.0'}
                  style={{ cursor: n.link ? 'pointer' : undefined }}
                >
                  <Group justify="space-between" wrap="nowrap">
                    <div>
                      <Text size="sm" fw={n.isRead ? 400 : 600}>
                        {n.title}
                      </Text>
                      <Text size="xs" c="dimmed" lineClamp={2}>
                        {n.body}
                      </Text>
                    </div>
                    <Text size="xs" c="dimmed" style={{ whiteSpace: 'nowrap' }}>
                      {dayjs(n.createdAt).fromNow()}
                    </Text>
                  </Group>
                </Paper>
              ))
            )}
          </Stack>
        </ScrollArea>
      </Popover.Dropdown>
    </Popover>
  )
}
```
