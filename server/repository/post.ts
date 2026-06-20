import type { Prisma } from '@prisma/client'
import { prisma } from '~/prisma/prismaClient'
import type { PrismaTransactionClient } from '../lib/transaction'
import { withNotFoundHandler } from '../lib/errors'

// タグのselectフィールドを統一
const tagSelectFields = {
  id: true,
  name: true,
  slug: true,
  color: true,
  createdAt: true,
  updatedAt: true
} as const

const authorSelectFields = {
  id: true,
  email: true,
  name: true,
  role: true,
  avatar: true,
  createdAt: true,
  updatedAt: true
} as const

const postTagSelect = {
  tag: {
    select: tagSelectFields
  }
} as const

const postBaseSelect = {
  id: true,
  title: true,
  content: true,
  published: true,
  authorId: true,
  createdAt: true,
  updatedAt: true
} as const

// タグを含むselectオプション
const postWithTagsSelect = {
  ...postBaseSelect,
  tags: {
    select: postTagSelect
  }
} as const

// 著者とタグを含むselectオプション
const postWithAuthorAndTagsSelect = {
  ...postBaseSelect,
  author: {
    select: authorSelectFields
  },
  tags: {
    select: postTagSelect
  }
} as const

function postWhereSearchFragment(
  search: string | undefined,
  mode: 'content' | 'contentAndAuthor'
): Prisma.PostWhereInput {
  if (!search) return {}
  if (mode === 'contentAndAuthor') {
    return {
      OR: [
        { title: { contains: search } },
        { content: { contains: search } },
        { author: { name: { contains: search } } },
        { author: { email: { contains: search } } }
      ]
    }
  }
  return {
    OR: [{ title: { contains: search } }, { content: { contains: search } }]
  }
}

export const postRepository = {
  async create(
    {
      data,
      tagIds
    }: {
      data: Prisma.PostCreateInput
      tagIds?: string[]
    },
    client: PrismaTransactionClient = prisma
  ) {
    return client.post.create({
      data: {
        ...data,
        ...(tagIds &&
          tagIds.length > 0 && {
            tags: {
              create: tagIds.map((tagId) => ({
                tag: {
                  connect: { id: tagId }
                }
              }))
            }
          })
      },
      select: postWithTagsSelect
    })
  },
  async findMany(client: PrismaTransactionClient = prisma) {
    return client.post.findMany({
      orderBy: { id: 'asc' }
    })
  },
  async findManyWithSql() {
    return prisma.post.findMany({
      orderBy: { id: 'asc' }
    })
  },
  async findManyWithAuthor() {
    return prisma.post.findMany({
      orderBy: { id: 'desc' },
      select: {
        ...postBaseSelect,
        author: {
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
            createdAt: true
            // profileなど不要なデータは除外
          }
        }
      }
      // relationLoadStrategy: 'join' // Prisma 5.0+で使用可能
    })
  },

  // 最適化版: 必要なフィールドのみ選択
  async findManyOptimized() {
    return prisma.post.findMany({
      orderBy: { id: 'desc' },
      select: {
        ...postBaseSelect,
        author: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
        // _countはリレーションが定義されている場合のみ使用可能
        // 例: comments, likes などのリレーションがある場合
        // _count: {
        //   select: {
        //     comments: true
        //   }
        // }
      }
    })
  },
  async findUnique(id: string, client: PrismaTransactionClient = prisma) {
    return client.post.findUnique({
      where: { id },
      select: postWithTagsSelect
    })
  },
  // 公開投稿の詳細取得（認証不要）
  async findPublicPost(id: string, client: PrismaTransactionClient = prisma) {
    return client.post.findFirst({
      where: { id, published: true },
      select: postWithAuthorAndTagsSelect
    })
  },
  async update(
    {
      id,
      data,
      tagIds
    }: {
      id: string
      data: Prisma.PostUpdateInput
      tagIds?: string[]
    },
    client: PrismaTransactionClient = prisma
  ) {
    // タグの更新がある場合
    if (tagIds !== undefined) {
      // 既存のタグ関連をすべて削除
      await client.postTag.deleteMany({
        where: { postId: id }
      })
      // 新しいタグ関連を作成
      if (tagIds.length > 0) {
        await client.postTag.createMany({
          data: tagIds.map((tagId) => ({ postId: id, tagId }))
        })
      }
    }

    return withNotFoundHandler('投稿', () =>
      client.post.update({
        where: { id },
        data,
        select: postWithTagsSelect
      })
    )
  },
  async delete(id: string, client: PrismaTransactionClient = prisma) {
    return withNotFoundHandler('投稿', () =>
      client.post.delete({
        where: { id }
      })
    )
  },
  async findManyByAuthor(
    authorId: string,
    options?: {
      search?: string
      sortField?: 'title' | 'createdAt' | 'updatedAt'
      sortOrder?: 'asc' | 'desc'
      skip?: number
      take?: number
      published?: boolean
    }
  ) {
    const where: Prisma.PostWhereInput = {
      authorId,
      ...(options?.published !== undefined && { published: options.published }),
      ...postWhereSearchFragment(options?.search, 'content')
    }

    const orderBy: Prisma.PostOrderByWithRelationInput = {
      [options?.sortField || 'createdAt']: options?.sortOrder || 'desc'
    }

    const [data, total] = await Promise.all([
      prisma.post.findMany({
        where,
        orderBy,
        skip: options?.skip,
        take: options?.take,
        select: postWithAuthorAndTagsSelect
      }),
      prisma.post.count({ where })
    ])

    return {
      data,
      total,
      page:
        options?.skip && options?.take
          ? Math.floor(options.skip / options.take) + 1
          : 1,
      pageSize: options?.take || total
    }
  },
  // 公開記事フィード
  async findPublicPosts(options: {
    page?: number
    pageSize?: number
    search?: string
    authorId?: string
  }) {
    const skip = ((options.page || 1) - 1) * (options.pageSize || 20)
    const take = options.pageSize || 20

    const where: Prisma.PostWhereInput = {
      published: true,
      ...(options.authorId && { authorId: options.authorId }),
      ...postWhereSearchFragment(options.search, 'content')
    }

    const [data, total] = await Promise.all([
      prisma.post.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
        select: {
          ...postBaseSelect,
          author: {
            select: {
              id: true,
              name: true,
              avatar: true
            }
          }
        }
      }),
      prisma.post.count({ where })
    ])

    return {
      data,
      total,
      page: options.page || 1,
      pageSize: take,
      totalPages: Math.ceil(total / take)
    }
  },
  // 汎用的なフィルター・ソート機能
  async findPostsWithFilter(options?: {
    search?: string
    sortField?: 'title' | 'createdAt' | 'updatedAt'
    sortOrder?: 'asc' | 'desc'
    skip?: number
    take?: number
    authorId?: string
    published?: boolean
  }) {
    const where: Prisma.PostWhereInput = {
      ...(options?.authorId && { authorId: options.authorId }),
      ...(options?.published !== undefined && { published: options.published }),
      ...postWhereSearchFragment(options?.search, 'content')
    }

    const orderBy: Prisma.PostOrderByWithRelationInput = {
      [options?.sortField || 'createdAt']: options?.sortOrder || 'desc'
    }

    const [data, total] = await Promise.all([
      prisma.post.findMany({
        where,
        orderBy,
        skip: options?.skip,
        take: options?.take || 10,
        select: postWithAuthorAndTagsSelect
      }),
      prisma.post.count({ where })
    ])

    return {
      data,
      total,
      page:
        options?.skip && options?.take
          ? Math.floor(options.skip / options.take) + 1
          : 1,
      pageSize: options?.take || 10,
      totalPages: Math.ceil(total / (options?.take || 10))
    }
  },

  // 管理者用：全投稿のフィルター・ソート機能
  async findAllPostsWithFilter(options?: {
    search?: string
    sortField?: 'title' | 'author' | 'createdAt' | 'updatedAt'
    sortOrder?: 'asc' | 'desc'
    skip?: number
    take?: number
  }) {
    const where: Prisma.PostWhereInput = {
      ...postWhereSearchFragment(options?.search, 'contentAndAuthor')
    }

    // ソートフィールドの処理
    let orderBy: Prisma.PostOrderByWithRelationInput
    if (options?.sortField === 'author') {
      orderBy = {
        author: { name: options?.sortOrder || 'desc' }
      }
    } else {
      orderBy = {
        [options?.sortField || 'createdAt']: options?.sortOrder || 'desc'
      }
    }

    const [data, total] = await Promise.all([
      prisma.post.findMany({
        where,
        orderBy,
        skip: options?.skip,
        take: options?.take || 10,
        select: {
          ...postBaseSelect,
          author: {
            select: authorSelectFields
          },
          tags: {
            select: postTagSelect
          }
        }
      }),
      prisma.post.count({ where })
    ])

    return {
      data,
      total,
      page:
        options?.skip && options?.take
          ? Math.floor(options.skip / options.take) + 1
          : 1,
      pageSize: options?.take || 10,
      totalPages: Math.ceil(total / (options?.take || 10))
    }
  },

  // 著者の投稿とタグ情報を取得
  async findByAuthorWithTags(
    authorId: string,
    client: PrismaTransactionClient = prisma
  ) {
    return client.post.findMany({
      where: { authorId },
      select: {
        ...postBaseSelect,
        tags: {
          select: postTagSelect
        }
      }
    })
  },

  // 複数IDと著者IDで投稿を検索
  async findManyByIdsAndAuthor(
    {
      postIds,
      authorId
    }: {
      postIds: string[]
      authorId: string
    },
    client: PrismaTransactionClient = prisma
  ) {
    return client.post.findMany({
      where: {
        id: { in: postIds },
        authorId
      }
    })
  },

  // 複数投稿の一括更新（著者IDチェック付き）
  async updateManyByIdsAndAuthor(
    {
      postIds,
      authorId,
      data
    }: {
      postIds: string[]
      authorId: string
      data: Prisma.PostUpdateManyMutationInput
    },
    client: PrismaTransactionClient = prisma
  ) {
    return client.post.updateMany({
      where: {
        id: { in: postIds },
        authorId
      },
      data
    })
  },

  // PostTagの一括削除
  async deletePostTags(
    postId: string,
    client: PrismaTransactionClient = prisma
  ) {
    return client.postTag.deleteMany({
      where: { postId }
    })
  },

  // 投稿者でフィルタリングしたうえで集約
  async aggregateByAuthors() {
    return prisma.post.groupBy({
      by: ['authorId'],
      _count: {
        _all: true
      }
    })
  }
}
