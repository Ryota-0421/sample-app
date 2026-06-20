import type { Prisma } from '@prisma/client'
import { userRepository } from '../repository/user'
import { supabaseAdmin } from '~/lib/supabase/admin'
import { ExternalServiceError } from '../lib/errors'
import { AUTH_PROVIDER } from '~/lib/auth/config'

// Supabase認証プロバイダーかどうかを判定
const isSupabaseAuth = AUTH_PROVIDER === 'supabase'

export const userService = {
  /**
   * ユーザーを作成し、認証プロバイダーのメタデータと同期
   * Supabase使用時のみメタデータ同期を行う（Cognitoではロールは Prisma DB で管理）
   */
  async createWithSupabaseSync(data: Prisma.UserCreateInput) {
    const user = await userRepository.create(data)
    // Supabase使用時のみメタデータを同期
    if (isSupabaseAuth && user.role) {
      await this.syncRoleWithSupabase(user.id, user.role)
    }
    return user
  },

  /**
   * ユーザー情報を更新し、ロールが変更された場合は認証プロバイダーと同期
   */
  async updateWithSupabaseSync({
    id,
    data
  }: {
    id: string
    data: Prisma.UserUpdateInput
  }) {
    const user = await userRepository.update({ id, data })
    // Supabase使用時のみメタデータを同期
    if (isSupabaseAuth && data.role !== undefined) {
      await this.syncRoleWithSupabase(id, user.role)
    }
    return user
  },

  /**
   * SupabaseメタデータとDBのロールを同期
   * Supabase認証時のみ使用される
   */
  async syncRoleWithSupabase(userId: string, role: string): Promise<boolean> {
    // Supabase以外の認証プロバイダーではスキップ
    if (!isSupabaseAuth) {
      return true
    }

    try {
      const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, {
        user_metadata: { role }
      })
      if (error) {
        // 本番環境では詳細なエラー情報は出力しない
        if (process.env.NODE_ENV === 'development') {
          console.error('Supabaseメタデータ同期エラー:', error)
        }
        throw new ExternalServiceError('Supabase', error)
      }
      return true
    } catch (error) {
      if (error instanceof ExternalServiceError) throw error
      // 本番環境では詳細なエラー情報は出力しない
      if (process.env.NODE_ENV === 'development') {
        console.error('Supabaseメタデータ同期失敗:', error)
      }
      throw new ExternalServiceError('Supabase', error)
    }
  },

  /**
   * ユーザーと認証プロバイダーのユーザーを削除
   */
  async deleteWithSupabase(id: string) {
    // 認証プロバイダーのユーザーを削除
    if (isSupabaseAuth) {
      // Supabase使用時
      try {
        const { error } = await supabaseAdmin.auth.admin.deleteUser(id)
        if (error) {
          console.error('Supabaseユーザー削除エラー:', error)
          throw new ExternalServiceError('Supabase', error)
        }
      } catch (error) {
        if (error instanceof ExternalServiceError) throw error
        console.error('Supabaseユーザー削除失敗:', error)
        throw new ExternalServiceError('Supabase', error)
      }
    } else {
      // Cognito使用時 - ユーザーのemailを取得してからCognitoユーザーを削除
      try {
        const user = await userRepository.findUnique(id)
        if (user?.email) {
          const { adminDeleteUser } = await import('~/lib/cognito/admin')
          const result = await adminDeleteUser(user.email)
          if (!result.success) {
            console.error('Cognitoユーザー削除エラー:', result.error)
            throw new ExternalServiceError('Cognito', new Error(result.error))
          }
        }
      } catch (error) {
        if (error instanceof ExternalServiceError) throw error
        console.error('Cognitoユーザー削除失敗:', error)
        throw new ExternalServiceError('Cognito', error)
      }
    }

    // DBのユーザーを削除（Prismaミドルウェアがエラーを自動処理）
    return await userRepository.delete(id)
  }
}
