import { TRPCError } from '@trpc/server'
import { $Enums } from '@prisma/client'
import { t } from '~/lib/trpc/trpc'
import { userRepository } from '../repository/user'
import { userService } from '../service/user'
import { performanceMiddleware } from './performance'
import { loggingMiddleware } from './logging'
import { getCurrentUser } from '~/lib/auth'
import { isProd } from '~/util/env'

// 認証ミドルウェア
/**
 * パブリックエンドポイント用（認証不要）
 * */
export const publicProcedure = t.procedure
  .use(performanceMiddleware)
  .use(loggingMiddleware)
  .use(async ({ next, ctx }) => next({ ctx }))

/**
 * 開発環境専用エンドポイント
 * セキュリティ: 本番では NOT_FOUND を返し外部から到達不可にする。
 * dev/* 配下の publicProcedure を本番で公開しないための共通ガード。
 */
export const devProcedure = publicProcedure.use(async ({ next }) => {
  if (isProd) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Not found'
    })
  }
  return next()
})

/**
 * 認証が必要なエンドポイント用
 * */
export const userProcedure = publicProcedure.use(async ({ next, ctx }) => {
  // contextに既にユーザー情報がある場合（Nativeアプリからのリクエストなど）はそれを使用
  if (ctx.authUser && ctx.userId) {
    return next({
      ctx: {
        userId: ctx.userId,
        authUser: ctx.authUser
      }
    })
  }

  // Webアプリからのリクエストの場合、Cookieベースの認証を処理
  // 抽象化層を使用してプロバイダー独立に認証
  const user = await getCurrentUser()

  if (!user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'You must be logged in'
    })
  }

  return next({
    ctx: {
      userId: user.id,
      authUser: user
    }
  })
})

/**
 *  ユーザーがADMINかどうかを確認する
 * */
export const adminProcedure = userProcedure.use(
  async ({ next, ctx: { userId, authUser } }) => {
    // メタデータからロールを確認
    const metadataRole = authUser?.metadata?.role

    // DBからもユーザー情報を取得
    const user = await userRepository.findUnique(userId)

    // メタデータとDBのロールが異なる場合、DBを優先してメタデータを更新
    if (user && metadataRole !== user.role) {
      await userService.syncRoleWithSupabase(userId, user.role)
    }

    if (user?.role !== $Enums.Role.ADMIN) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'You must be a Admin.'
      })
    }
    return next({ ctx: { userId } })
  }
)
