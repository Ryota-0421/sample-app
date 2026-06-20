import { z } from 'zod'
import type { inferProcedureOutput } from '@trpc/server'
import { router } from '~/lib/trpc/trpc'
import { publicProcedure, userProcedure } from '../middleware'
import { authorService } from '../service/author'

const publicRouter = router({
  /**
   * 著者ランキング取得
   */
  ranking: publicProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(10),
        sortBy: z
          .enum(['score', 'posts', 'recent', 'engagement'])
          .default('score')
      })
    )
    .query(async ({ input }) => {
      return await authorService.generateAuthorRanking({
        limit: input.limit,
        sortBy: input.sortBy
      })
    }),

  /**
   * 特定の著者の詳細情報取得
   */
  getDetails: publicProcedure
    .input(
      z.object({
        userId: z.string()
      })
    )
    .query(async ({ input }) => {
      return await authorService.getAuthorDetails(input.userId)
    })
})

const userRouter = router({
  /**
   * 自分の著者情報取得
   */
  getMyDetails: userProcedure.query(async ({ ctx }) => {
    return await authorService.getAuthorDetails(ctx.userId)
  })
})

/**
 * 著者ランキング用のルーター
 */
export const authorRouter = router({
  public: publicRouter,
  user: userRouter
})

// 型定義のエクスポート
export type AuthorRankingOutput = inferProcedureOutput<
  typeof authorRouter.public.ranking
>
export type AuthorDetailsOutput = inferProcedureOutput<
  typeof authorRouter.public.getDetails
>
