import type { Prisma } from '@prisma/client'
import { prisma } from '~/prisma/prismaClient'
import type { PrismaTransactionClient } from '../lib/transaction'
import { withNotFoundHandler } from '../lib/errors'

// タグの基本フィールド
const tagBaseFields = {
  id: true,
  name: true,
  slug: true,
  color: true,
  createdAt: true,
  updatedAt: true
} as const

// タグの詳細情報（投稿数を含む）
const tagDetailSelect = {
  ...tagBaseFields,
  _count: {
    select: {
      posts: true
    }
  }
} as const

export const tagRepository = {
  // 全タグ取得
  async findMany(tx: PrismaTransactionClient = prisma) {
    return await tx.tag.findMany({
      select: tagDetailSelect,
      orderBy: { name: 'asc' }
    })
  },

  // IDでタグ取得
  async findUnique(id: string, tx: PrismaTransactionClient = prisma) {
    return await tx.tag.findUnique({
      where: { id },
      select: tagDetailSelect
    })
  },

  // スラッグでタグ取得
  async findBySlug(slug: string) {
    return await prisma.tag.findUnique({
      where: { slug },
      select: tagDetailSelect
    })
  },

  // タグ作成
  async create(
    data: Prisma.TagCreateInput,
    tx: PrismaTransactionClient = prisma
  ) {
    return await tx.tag.create({
      data,
      select: tagDetailSelect
    })
  },

  // タグ更新
  async update(
    { id, data }: { id: string; data: Prisma.TagUpdateInput },
    tx: PrismaTransactionClient = prisma
  ) {
    return withNotFoundHandler('タグ', () =>
      tx.tag.update({
        where: { id },
        data,
        select: tagDetailSelect
      })
    )
  },

  // タグ削除
  async delete(id: string, tx: PrismaTransactionClient = prisma) {
    return withNotFoundHandler('タグ', () =>
      tx.tag.delete({
        where: { id }
      })
    )
  },

  // タグに紐づく投稿数を取得
  async getPostCount(tagId: string) {
    return await prisma.postTag.count({
      where: { tagId }
    })
  },

  // 投稿に紐づくタグを取得
  async findByPostId(postId: string) {
    return await prisma.tag.findMany({
      where: {
        posts: {
          some: {
            postId
          }
        }
      },
      select: tagBaseFields,
      orderBy: { name: 'asc' }
    })
  },

  // 投稿とタグの関連付け
  async connectPostTags(
    {
      postId,
      tagIds
    }: {
      postId: string
      tagIds: string[]
    },
    tx: PrismaTransactionClient = prisma
  ) {
    // 既存の関連を削除
    await tx.postTag.deleteMany({
      where: { postId }
    })

    // 新しい関連を作成
    if (tagIds.length > 0) {
      await tx.postTag.createMany({
        data: tagIds.map((tagId) => ({
          postId,
          tagId
        }))
      })
    }
  },

  // 複数のタグの存在確認
  async findManyByIds(tagIds: string[], tx: PrismaTransactionClient = prisma) {
    return await tx.tag.findMany({
      where: { id: { in: tagIds } }
    })
  },

  // 著者別タグ使用頻度を取得
  async getTagUsageByAuthor(authorId: string, limit = 10) {
    const tagUsage = await prisma.postTag.groupBy({
      by: ['tagId'],
      where: {
        post: {
          authorId
        }
      },
      _count: {
        tagId: true
      },
      orderBy: {
        _count: {
          tagId: 'desc'
        }
      },
      take: limit
    })

    const tags = await prisma.tag.findMany({
      where: {
        id: {
          in: tagUsage.map((t) => t.tagId)
        }
      }
    })

    return tagUsage
      .map((usage) => {
        const tag = tags.find((t) => t.id === usage.tagId)
        if (!tag) return null
        return {
          tag,
          count: usage._count.tagId
        }
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
  }
}
