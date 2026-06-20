# チャット実装リファレンス (Backend)

## Prismaモデル例

```prisma
model ChatRoom {
  id        String           @id @default(cuid())
  name      String?          // null for 1:1 DM
  isGroup   Boolean          @default(false)
  members   ChatRoomMember[]
  messages  ChatMessage[]
  createdAt DateTime         @default(now())
  updatedAt DateTime         @updatedAt
}

model ChatRoomMember {
  id         String   @id @default(cuid())
  roomId     String
  room       ChatRoom @relation(fields: [roomId], references: [id], onDelete: Cascade)
  userId     String
  user       User     @relation(fields: [userId], references: [id])
  joinedAt   DateTime @default(now())
  lastReadAt DateTime @default(now())

  @@unique([roomId, userId])
  @@index([userId])
  @@index([roomId])
}

model ChatMessage {
  id        String   @id @default(cuid())
  roomId    String
  room      ChatRoom @relation(fields: [roomId], references: [id], onDelete: Cascade)
  senderId  String
  sender    User     @relation(fields: [senderId], references: [id])
  content   String
  createdAt DateTime @default(now())

  @@index([roomId, createdAt])
  @@index([senderId])
}
```

## Schema層

### `schema/chatRoom.ts`

```typescript
import { z } from 'zod'

export const createChatRoomSchema = z.object({
  name: z.string().max(100).optional(),
  isGroup: z.boolean().default(false),
  memberIds: z.array(z.string()).min(1),
})

export const findOrCreateDmRoomSchema = z.object({
  targetUserId: z.string(),
})

export type CreateChatRoomInput = z.infer<typeof createChatRoomSchema>
export type FindOrCreateDmRoomInput = z.infer<
  typeof findOrCreateDmRoomSchema
>
```

### `schema/chatMessage.ts`

```typescript
import { z } from 'zod'

export const sendChatMessageSchema = z.object({
  roomId: z.string(),
  content: z.string().min(1).max(5000),
})

export const getChatMessagesSchema = z.object({
  roomId: z.string(),
  cursor: z.string().optional(),
  limit: z.number().min(1).max(100).default(50),
})

export type SendChatMessageInput = z.infer<
  typeof sendChatMessageSchema
>
export type GetChatMessagesInput = z.infer<
  typeof getChatMessagesSchema
>
```

## Repository層

### `server/repository/chatRoom.ts`

```typescript
import type { Prisma } from '@prisma/client'
import { prisma } from '~/prisma/prismaClient'
import type { PrismaTransactionClient } from '../lib/transaction'

export const chatRoomRepository = {
  async create(
    data: {
      name?: string
      isGroup: boolean
      memberIds: string[]
    },
    tx: PrismaTransactionClient = prisma
  ) {
    return tx.chatRoom.create({
      data: {
        name: data.name,
        isGroup: data.isGroup,
        members: {
          create: data.memberIds.map((userId) => ({
            userId,
          })),
        },
      },
      include: {
        members: { include: { user: true } },
      },
    })
  },

  async findDmRoom(
    userIdA: string,
    userIdB: string,
    tx: PrismaTransactionClient = prisma
  ) {
    return tx.chatRoom.findFirst({
      where: {
        isGroup: false,
        AND: [
          { members: { some: { userId: userIdA } } },
          { members: { some: { userId: userIdB } } },
        ],
      },
      include: {
        members: { include: { user: true } },
      },
    })
  },

  async findByUserId(
    userId: string,
    tx: PrismaTransactionClient = prisma
  ) {
    return tx.chatRoom.findMany({
      where: {
        members: { some: { userId } },
      },
      include: {
        members: { include: { user: true } },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: { sender: true },
        },
        _count: {
          select: {
            messages: {
              where: {
                createdAt: {
                  gt: tx.chatRoomMember
                    ? undefined
                    : new Date(0),
                },
              },
            },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    })
  },

  async updateLastRead(
    roomId: string,
    userId: string,
    tx: PrismaTransactionClient = prisma
  ) {
    return tx.chatRoomMember.update({
      where: {
        roomId_userId: { roomId, userId },
      },
      data: { lastReadAt: new Date() },
    })
  },
}
```

### `server/repository/chatMessage.ts`

```typescript
import { prisma } from '~/prisma/prismaClient'
import type { PrismaTransactionClient } from '../lib/transaction'

export const chatMessageRepository = {
  async create(
    data: {
      roomId: string
      senderId: string
      content: string
    },
    tx: PrismaTransactionClient = prisma
  ) {
    const message = await tx.chatMessage.create({
      data: {
        roomId: data.roomId,
        senderId: data.senderId,
        content: data.content,
      },
      include: { sender: true },
    })

    // Update room's updatedAt
    await tx.chatRoom.update({
      where: { id: data.roomId },
      data: { updatedAt: new Date() },
    })

    return message
  },

  async findByRoomId(
    roomId: string,
    options: { cursor?: string; limit: number } = {
      limit: 50,
    },
    tx: PrismaTransactionClient = prisma
  ) {
    return tx.chatMessage.findMany({
      where: { roomId },
      include: { sender: true },
      orderBy: { createdAt: 'desc' },
      take: options.limit + 1,
      ...(options.cursor
        ? { cursor: { id: options.cursor }, skip: 1 }
        : {}),
    })
  },
}
```

## Router層

### `server/router/chat.ts`

```typescript
import { z } from 'zod'
import { router } from '~/lib/trpc/trpc'
import { userProcedure } from '../middleware'
import { chatRoomRepository } from '../repository/chatRoom'
import { chatMessageRepository } from '../repository/chatMessage'
import {
  createChatRoomSchema,
  findOrCreateDmRoomSchema,
} from '~/schema/chatRoom'
import {
  sendChatMessageSchema,
  getChatMessagesSchema,
} from '~/schema/chatMessage'
import { ablyRest } from '~/lib/ably/client'

const userRouter = router({
  // Room operations
  createRoom: userProcedure
    .input(createChatRoomSchema)
    .mutation(async ({ ctx, input }) => {
      const memberIds = [...new Set([ctx.user.id, ...input.memberIds])]
      return chatRoomRepository.create({
        name: input.name,
        isGroup: input.isGroup,
        memberIds,
      })
    }),

  findOrCreateDm: userProcedure
    .input(findOrCreateDmRoomSchema)
    .mutation(async ({ ctx, input }) => {
      const existing = await chatRoomRepository.findDmRoom(
        ctx.user.id,
        input.targetUserId
      )
      if (existing) return existing

      return chatRoomRepository.create({
        isGroup: false,
        memberIds: [ctx.user.id, input.targetUserId],
      })
    }),

  listRooms: userProcedure.query(async ({ ctx }) => {
    return chatRoomRepository.findByUserId(ctx.user.id)
  }),

  // Message operations
  getMessages: userProcedure
    .input(getChatMessagesSchema)
    .query(async ({ input }) => {
      const messages = await chatMessageRepository.findByRoomId(
        input.roomId,
        { cursor: input.cursor, limit: input.limit }
      )

      const hasMore = messages.length > input.limit
      const items = hasMore ? messages.slice(0, -1) : messages

      return {
        items: items.reverse(),
        nextCursor: hasMore ? items[0]?.id : undefined,
      }
    }),

  sendMessage: userProcedure
    .input(sendChatMessageSchema)
    .mutation(async ({ ctx, input }) => {
      const message = await chatMessageRepository.create({
        roomId: input.roomId,
        senderId: ctx.user.id,
        content: input.content,
      })

      // Publish to Ably channel (server-side, reliable)
      const channel = ablyRest.channels.get(
        `chat:${input.roomId}`
      )
      await channel.publish('message', {
        id: message.id,
        senderId: message.senderId,
        senderName: message.sender.name,
        content: message.content,
        createdAt: message.createdAt.toISOString(),
      })

      return message
    }),

  markAsRead: userProcedure
    .input(z.object({ roomId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      return chatRoomRepository.updateLastRead(
        input.roomId,
        ctx.user.id
      )
    }),
})

export const chatRouter = router({ user: userRouter })
```

### `server/router/index.ts` に登録

```typescript
import { chatRouter } from './chat'

export const appRouter = router({
  // ... existing routers
  chat: chatRouter,
})
```
