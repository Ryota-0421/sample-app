import { router } from '~/lib/trpc/trpc'
import { postRepository } from '../repository/post'
import { userProcedure, publicProcedure, adminProcedure } from '../middleware'
import {
  postCreateSchema,
  postDeleteSchema,
  postUpdateSchema,
  postFindSchema,
  postPublicFeedSchema,
  postMyListSchema,
  postTogglePublishSchema,
  postListAllForAdminSchema
} from '~/schema/post'
import { AuthorizationError, NotFoundError } from '../lib/errors'
import type { inferProcedureOutput } from '@trpc/server'
import type { PostListAllForAdminSchema, PostMyListSchema } from '~/schema/post'

function pagedPostListOptionsForRepository(
  input: PostMyListSchema | undefined,
  ctx: { userId: string }
) {
  const page = input?.page ?? 1
  const pageSize = input?.pageSize ?? 10
  return {
    search: input?.search,
    sortField: input?.sortField,
    sortOrder: input?.sortOrder,
    skip: (page - 1) * pageSize,
    take: pageSize,
    authorId: ctx.userId,
    published: input?.published
  }
}

function pagedAdminPostListOptionsForRepository(
  input: PostListAllForAdminSchema | undefined
) {
  const page = input?.page ?? 1
  const pageSize = input?.pageSize ?? 10
  return {
    search: input?.search,
    sortField: input?.sortField,
    sortOrder: input?.sortOrder,
    skip: (page - 1) * pageSize,
    take: pageSize
  }
}

function assertPostOwner(post: { authorId: string }, userId: string) {
  if (post.authorId !== userId) {
    throw new AuthorizationError('この投稿を編集する権限がありません')
  }
}

const publicRouter = router({
  // 公開記事フィード（認証不要）
  feed: publicProcedure.input(postPublicFeedSchema).query(async ({ input }) => {
    return await postRepository.findPublicPosts({
      page: input.page,
      pageSize: input.pageSize,
      search: input.search,
      authorId: input.authorId
    })
  }),

  // 公開記事詳細（認証不要）
  find: publicProcedure.input(postFindSchema).query(async ({ input }) => {
    const post = await postRepository.findPublicPost(input)
    if (!post) throw new NotFoundError('投稿')
    return post
  })
})

const userRouter = router({
  list: userProcedure.query(async () => {
    return await postRepository.findMany()
  }),

  myList: userProcedure
    .input(postMyListSchema)
    .query(async ({ ctx, input }) => {
      return await postRepository.findPostsWithFilter(
        pagedPostListOptionsForRepository(input, ctx)
      )
    }),

  find: userProcedure.input(postFindSchema).query(async ({ input, ctx }) => {
    const post = await postRepository.findUnique(input)
    if (!post) throw new NotFoundError('投稿')
    // 非公開記事は著者本人のみ閲覧可能
    if (!post.published && post.authorId !== ctx.userId) {
      throw new NotFoundError('投稿')
    }
    return post
  }),

  create: userProcedure
    .input(postCreateSchema)
    .mutation(async ({ input, ctx }) => {
      // ログインユーザーのIDを著者として設定
      const { tagIds, ...postData } = input

      return await postRepository.create({
        data: {
          ...postData,
          author: {
            connect: { id: ctx.userId }
          }
        },
        tagIds
      })
    }),

  update: userProcedure
    .input(postUpdateSchema)
    .mutation(async ({ input, ctx }) => {
      const post = await postRepository.findUnique(input.id)
      if (!post) throw new NotFoundError('投稿')
      assertPostOwner(post, ctx.userId)

      const { id, tagIds, ...data } = input

      return await postRepository.update({
        id,
        data,
        tagIds
      })
    }),

  delete: userProcedure
    .input(postDeleteSchema)
    .mutation(async ({ input, ctx }) => {
      const post = await postRepository.findUnique(input)
      if (!post) throw new NotFoundError('投稿')
      assertPostOwner(post, ctx.userId)

      return await postRepository.delete(input)
    }),

  // 公開/非公開切り替え（自分の投稿のみ）
  togglePublish: userProcedure
    .input(postTogglePublishSchema)
    .mutation(async ({ input, ctx }) => {
      const post = await postRepository.findUnique(input.id)
      if (!post) throw new NotFoundError('投稿')
      assertPostOwner(post, ctx.userId)

      return await postRepository.update({
        id: input.id,
        data: {
          published: !post.published
        }
      })
    })
})

const adminRouter = router({
  list: adminProcedure
    .input(postListAllForAdminSchema)
    .query(async ({ input }) => {
      return await postRepository.findAllPostsWithFilter(
        pagedAdminPostListOptionsForRepository(input)
      )
    }),
  delete: adminProcedure.input(postDeleteSchema).mutation(async ({ input }) => {
    return await postRepository.delete(input)
  })
})

export const postRouter = router({
  public: publicRouter,
  user: userRouter,
  admin: adminRouter
})

// tRPC Output型定義
export type PostFindOutput = inferProcedureOutput<typeof postRouter.user.find>
export type PostMyListOutput = inferProcedureOutput<
  typeof postRouter.user.myList
>
export type PostListAllForAdminOutput = inferProcedureOutput<
  typeof postRouter.admin.list
>
export type PostListItem = PostMyListOutput['data'][number]

export type PostListWithPrismaReturnType = inferProcedureOutput<
  typeof postRouter.user.list
>
export type PublicFeedReturnType = inferProcedureOutput<
  typeof postRouter.public.feed
>
