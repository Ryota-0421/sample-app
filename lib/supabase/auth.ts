/**
 * Supabase認証プロバイダー - サーバーサイド実装
 *
 * このファイルはサーバーコンポーネントからのみインポートされるべきです。
 * クライアントコンポーネントからは auth-browser.ts を使用してください。
 */
import type {
  AuthServerProvider,
  AuthSession,
  SignUpOptions,
  UpdateEmailResult,
  UpdatePasswordResult,
  ResetPasswordResult
} from '~/lib/auth/types'
import {
  signInResultFromPasswordFlow,
  signUpResultFromSupabase,
  supabaseUserToAuthUser
} from './mapSupabaseUser'

export const supabaseServerProvider: AuthServerProvider = {
  async getCurrentUser() {
    const { createClient } = await import('./client')
    const supabase = await createClient()
    const {
      data: { user }
    } = await supabase.auth.getUser()

    if (!user) return undefined
    return supabaseUserToAuthUser(user)
  },

  async getSession(): Promise<AuthSession | undefined> {
    const { createClient } = await import('./client')
    const supabase = await createClient()
    const {
      data: { session }
    } = await supabase.auth.getSession()

    if (!session?.user) return undefined

    return {
      user: supabaseUserToAuthUser(session.user),
      accessToken: session.access_token,
      idToken: undefined,
      expiresAt: session.expires_at
    }
  },

  async getAccessToken(): Promise<string | undefined> {
    const session = await this.getSession()
    return session?.accessToken
  },

  async getIdToken(): Promise<string | undefined> {
    return undefined
  },

  async getUserFromAuthHeader(authorizationHeader: string | undefined) {
    const { getUserFromAuthorizationHeader } = await import('./client')
    const user = await getUserFromAuthorizationHeader(
      authorizationHeader ?? null
    )

    if (!user) return undefined
    return supabaseUserToAuthUser(user)
  },

  async signOut(): Promise<void> {
    const { createClient } = await import('./client')
    const supabase = await createClient(true)
    await supabase.auth.signOut()
  },

  async signIn(email: string, password: string) {
    const { createClient } = await import('./client')
    const supabase = await createClient(true)
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })
    return signInResultFromPasswordFlow(data.user ?? null, error)
  },

  async signUp(email: string, password: string, options?: SignUpOptions) {
    const { createClient } = await import('./client')
    const supabase = await createClient(true)
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          ...(options?.name ? { name: options.name } : {}),
          ...(options?.role ? { role: options.role } : {})
        },
        emailRedirectTo: options?.redirectTo
      }
    })
    return signUpResultFromSupabase(data.user ?? undefined, error)
  },

  async updateEmail(newEmail: string): Promise<UpdateEmailResult> {
    const currentUser = await this.getCurrentUser()
    if (!currentUser) {
      return { success: false, error: 'ユーザーが認証されていません' }
    }

    const { supabaseAdmin } = await import('./admin')
    const { error } = await supabaseAdmin.auth.admin.updateUserById(
      currentUser.id,
      { email: newEmail, email_confirm: true }
    )

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true }
  },

  async updatePassword(newPassword: string): Promise<UpdatePasswordResult> {
    const { createClient } = await import('./client')
    const supabase = await createClient()
    const { error } = await supabase.auth.updateUser({ password: newPassword })

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true }
  },

  async resetPassword(
    email: string,
    redirectTo?: string
  ): Promise<ResetPasswordResult> {
    const { createClient } = await import('./client')
    const supabase = await createClient()
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo
    })

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true }
  }
}
