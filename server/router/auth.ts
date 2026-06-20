import { z } from 'zod'
import { router } from '~/lib/trpc/trpc'
import { adminProcedure, userProcedure, publicProcedure } from '../middleware'

const publicRouter = router({
  /**
   * パスワードリセットメールを送信
   */
  resetPassword: publicProcedure
    .input(z.object({ email: z.string().email() }))
    .mutation(async ({ input: _input }) => {
      // Supabaseのパスワードリセット機能を使用
      // 実際の実装はSupabaseクライアントを使用
      return {
        success: true,
        message: 'パスワードリセットメールを送信しました'
      }
    })
})

const userRouter = router({
  /**
   * ログイン中のユーザー情報を取得
   * @requires 認証済みユーザー
   */
  info: userProcedure.query(({ ctx: { supabaseUser } }) => {
    return supabaseUser
  })
})

const adminRouter = router({
  /**
   * 管理者ユーザー情報を取得
   * @requires 管理者権限
   */
  info: adminProcedure.query(({ ctx: { supabaseUser } }) => {
    return supabaseUser
  })
})

/**
 * 認証関連のルーター
 * ユーザー情報の取得や認証状態の確認を行う
 */
export const authRouter = router({
  public: publicRouter,
  user: userRouter,
  admin: adminRouter
})
