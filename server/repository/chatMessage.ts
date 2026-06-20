import { prisma } from '~/prisma/prismaClient'
import type {
  ChatMessageInput,
  ChatMessageListInput,
  ChatMessageLatestInput
} from '~/schema/chatMessage'

export const chatMessageRepository = {
  // メッセージ一覧を取得
  findMany: async (input?: ChatMessageListInput) => {
    const messages = await prisma.chatMessage.findMany({
      orderBy: { createdAt: 'desc' },
      take: input?.limit || 50
    })

    // 新しいメッセージが下に表示されるように反転
    return messages.reverse()
  },

  // メッセージを作成
  create: async (data: ChatMessageInput) => {
    return await prisma.chatMessage.create({
      data
    })
  },

  // 最新のメッセージを取得（ポーリング用）
  findLatest: async (input: ChatMessageLatestInput) => {
    const where = input.lastMessageId
      ? {
          createdAt: {
            gt: (
              await prisma.chatMessage.findUnique({
                where: { id: input.lastMessageId }
              })
            )?.createdAt
          }
        }
      : {}

    return await prisma.chatMessage.findMany({
      where,
      orderBy: { createdAt: 'asc' }
    })
  },

  // 特定のメッセージを取得
  findUnique: async (id: string) => {
    return await prisma.chatMessage.findUnique({
      where: { id }
    })
  }
}
