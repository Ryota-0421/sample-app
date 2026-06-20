import { z } from 'zod'
import {
  devProcedure,
  userProcedure,
  adminProcedure
} from '~/server/middleware'
import { router } from '~/lib/trpc/trpc'
import {
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  DatabaseError,
  TransientError,
  InternalError,
  DomainError
} from '~/server/lib/errors'
import { domainErrorSchema } from '~/schema/errorTest'

/**
 * エラーハンドリングテスト用ルーター
 * 開発環境でのみ使用可能
 */
export const errorTestRouter = router({
  /**
   * 通常の成功レスポンス
   */
  success: devProcedure
    .input(
      z.object({
        message: z.string().optional()
      })
    )
    .mutation(async ({ input }) => {
      return {
        success: true,
        message: input.message || '正常に処理されました'
      }
    }),

  /**
   * 認証エラーのテスト
   */
  authenticationError: devProcedure.mutation(async () => {
    throw new AuthenticationError()
  }),

  /**
   * カスタムメッセージ付き認証エラー
   */
  customAuthenticationError: devProcedure.mutation(async () => {
    throw new AuthenticationError('カスタム認証エラーメッセージ')
  }),

  /**
   * 認可エラーのテスト
   */
  authorizationError: userProcedure.mutation(async () => {
    throw new AuthorizationError()
  }),

  /**
   * カスタムメッセージ付き認可エラー
   */
  customAuthorizationError: userProcedure.mutation(async () => {
    throw new AuthorizationError('この操作を実行する権限がありません')
  }),

  /**
   * NotFoundエラーのテスト
   */
  notFoundError: devProcedure
    .input(
      z.object({
        resource: z.string().default('ユーザー')
      })
    )
    .mutation(async ({ input }) => {
      throw new NotFoundError(input.resource)
    }),

  /**
   * 競合エラーのテスト
   */
  conflictError: devProcedure.mutation(async () => {
    throw new ConflictError('このメールアドレスは既に使用されています')
  }),

  /**
   * レート制限エラーのテスト
   */
  rateLimitError: devProcedure.mutation(async () => {
    throw new RateLimitError()
  }),

  /**
   * データベースエラーのテスト
   */
  databaseError: devProcedure
    .input(
      z.object({
        operation: z.string().default('INSERT')
      })
    )
    .mutation(async ({ input }) => {
      throw new DatabaseError(input.operation, new Error('Connection refused'))
    }),

  /**
   * 通常のErrorオブジェクト
   */
  standardError: devProcedure.mutation(async () => {
    throw new Error('通常のエラーメッセージ')
  }),

  /**
   * 認証が必要なエンドポイント（ユーザー）
   */
  requireAuth: userProcedure.mutation(async ({ ctx }) => {
    return {
      success: true,
      userId: ctx.userId,
      message: '認証済みユーザーのみアクセス可能'
    }
  }),

  /**
   * 管理者権限が必要なエンドポイント
   */
  requireAdmin: adminProcedure.mutation(async ({ ctx }) => {
    return {
      success: true,
      userId: ctx.userId,
      message: '管理者のみアクセス可能'
    }
  }),

  /**
   * 一時障害エラーのテスト（再試行推奨）
   */
  transientError: devProcedure.mutation(async () => {
    throw new TransientError(
      'サービスが一時的に利用できません。再試行してください'
    )
  }),

  /**
   * 内部エラーのテスト（バグ系）
   */
  internalError: devProcedure.mutation(async () => {
    // null参照のシミュレーション
    // biome-ignore lint/suspicious/noExplicitAny: intentional any for error testing
    const obj: any = null
    try {
      // これは失敗してInternalErrorを投げる
      return obj.someProperty
    } catch (error) {
      throw new InternalError('予期しないエラーが発生しました', error)
    }
  }),

  /**
   * ドメインエラーのテスト（業務ルール違反）
   */
  domainError: devProcedure
    .input(domainErrorSchema)
    .mutation(async ({ input }) => {
      // 業務ルール：残席数より多い席は予約できない
      if (input.requestedSeats > input.seats) {
        throw new DomainError(
          `予約可能な席数を超えています。残席数: ${input.seats}席`
        )
      }
      return {
        success: true,
        message: `${input.requestedSeats}席を予約しました`
      }
    })
})
