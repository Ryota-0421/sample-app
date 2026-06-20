import { router } from '~/lib/trpc/trpc'
import { tagRepository } from '../repository/tag'
import { adminProcedure, publicProcedure } from '../middleware'
import {
  tagCreateSchema,
  tagUpdateSchema,
  tagDeleteSchema,
  tagFindSchema
} from '~/schema/tag'
import { NotFoundError, ConflictError } from '../lib/errors'
import type { inferProcedureOutput } from '@trpc/server'

const publicRouter = router({
  // 全タグ取得（認証不要）
  list: publicProcedure.query(async () => {
    return await tagRepository.findMany()
  }),

  // IDでタグ取得（認証不要）
  find: publicProcedure.input(tagFindSchema).query(async ({ input }) => {
    const tag = await tagRepository.findUnique(input)
    if (!tag) throw new NotFoundError('タグ')
    return tag
  }),

  // 投稿に紐づくタグ取得（認証不要）
  findByPostId: publicProcedure
    .input(tagFindSchema)
    .query(async ({ input }) => {
      return await tagRepository.findByPostId(input)
    })
})

const adminRouter = router({
  // タグ作成（管理者のみ）
  create: adminProcedure.input(tagCreateSchema).mutation(async ({ input }) => {
    return await tagRepository.create(input)
  }),

  // タグ更新（管理者のみ）
  update: adminProcedure.input(tagUpdateSchema).mutation(async ({ input }) => {
    const { id, ...data } = input
    return await tagRepository.update({ id, data })
  }),

  // タグ削除（管理者のみ）
  delete: adminProcedure.input(tagDeleteSchema).mutation(async ({ input }) => {
    // 削除前に投稿数を確認
    const postCount = await tagRepository.getPostCount(input)
    if (postCount > 0)
      throw new ConflictError(
        `このタグは${postCount}件の投稿で使用されています。削除できません。`
      )
    return await tagRepository.delete(input)
  })
})

export const tagRouter = router({
  public: publicRouter,
  admin: adminRouter
})

// tRPC Output型定義
export type TagListOutput = inferProcedureOutput<typeof tagRouter.public.list>
export type TagFindOutput = inferProcedureOutput<typeof tagRouter.public.find>
export type TagFindByPostIdOutput = inferProcedureOutput<
  typeof tagRouter.public.findByPostId
>
export type TagListItem = TagListOutput[number]
