import type { Prisma } from '@prisma/client'
import { prisma } from '~/prisma/prismaClient'
import type { PrismaTransactionClient } from '../lib/transaction'
import { withNotFoundHandler } from '../lib/errors'

export const userRepository = {
  async create(
    data: Prisma.UserCreateInput,
    client: PrismaTransactionClient = prisma
  ) {
    return client.user.create({
      data
    })
  },
  async findMany(client: PrismaTransactionClient = prisma) {
    return client.user.findMany({
      orderBy: { id: 'asc' }
    })
  },

  async findManyWithFilter(options?: { search?: string }) {
    const where: Prisma.UserWhereInput = {
      ...(options?.search && {
        OR: [
          { name: { contains: options.search } },
          { email: { contains: options.search } }
        ]
      })
    }

    return prisma.user.findMany({
      where,
      orderBy: { id: 'asc' }
    })
  },
  async findUnique(id: string, client: PrismaTransactionClient = prisma) {
    return client.user.findUnique({
      where: { id }
    })
  },
  async update(
    {
      id,
      data
    }: {
      id: string
      data: Prisma.UserUpdateInput
    },
    client: PrismaTransactionClient = prisma
  ) {
    return withNotFoundHandler('ユーザー', () =>
      client.user.update({
        where: { id },
        data
      })
    )
  },
  /**
   * 投稿を含むユーザー一覧を取得（ランキング用）
   * 投稿がある著者のみを取得し、必要な統計データを含める
   */
  async findAuthorsWithPosts() {
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    return prisma.user.findMany({
      where: {
        posts: {
          some: {} // 投稿が1つ以上ある著者のみ
        }
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        posts: {
          select: {
            id: true,
            title: true,
            content: true,
            published: true,
            createdAt: true,
            updatedAt: true,
            // TODO: viewCount, likeCountを追加後にコメントを外す
            // viewCount: true,
            // likeCount: true,
            tags: {
              select: {
                tagId: true,
                tag: {
                  select: {
                    id: true,
                    name: true
                  }
                }
              }
            }
          }
        }
      }
    })
  },
  /**
   * 特定ユーザーの投稿統計を取得
   */
  async getUserPostStats(userId: string) {
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        posts: {
          select: {
            id: true,
            published: true,
            content: true,
            createdAt: true,
            // TODO: viewCount, likeCountを追加後にコメントを外す
            // viewCount: true,
            // likeCount: true,
            tags: {
              select: {
                tagId: true
              }
            }
          }
        }
      }
    })

    if (!user) return null

    const posts = user.posts
    const recentPosts = posts.filter((p) => p.createdAt >= thirtyDaysAgo)
    const uniqueTags = new Set(posts.flatMap((p) => p.tags.map((t) => t.tagId)))

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        avatar: '',
        web: ''
      },
      postCount: posts.length,
      publishedPostCount: posts.filter((p) => p.published).length,
      recentPostCount: recentPosts.length,
      uniqueTagCount: uniqueTags.size,
      averagePostLength:
        posts.length > 0
          ? posts.reduce((sum, p) => sum + p.content.length, 0) / posts.length
          : 0,
      // TODO: viewCount, likeCountを追加後に実装
      totalViews: 0,
      totalLikes: 0
    }
  },
  async delete(id: string, client: PrismaTransactionClient = prisma) {
    return withNotFoundHandler('ユーザー', () =>
      client.user.delete({
        where: { id }
      })
    )
  }
}
