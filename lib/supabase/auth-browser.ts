/**
 * Supabase認証プロバイダー - ブラウザサイド実装
 *
 * このファイルはクライアントコンポーネントから使用されます。
 * サーバーコンポーネントからは auth.ts を使用してください。
 */
import type { AuthBrowserProvider } from '~/lib/auth/types'
import {
  signInResultFromPasswordFlow,
  signUpResultFromSupabase,
  supabaseUserToAuthUser
} from './mapSupabaseUser'

export const supabaseBrowserProvider: AuthBrowserProvider = {
  async signIn(email: string, password: string) {
    const { supabase } = await import('./client-browser')
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })
    return signInResultFromPasswordFlow(data.user ?? null, error)
  },

  async signUp(email: string, password: string, name?: string) {
    const { supabase } = await import('./client-browser')
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: name ? { name } : undefined
      }
    })
    return signUpResultFromSupabase(data.user ?? undefined, error)
  },

  async confirmSignUp(_email: string, _code: string) {
    return { success: true }
  },

  async signOut(): Promise<void> {
    const { supabase } = await import('./client-browser')
    await supabase.auth.signOut()
  },

  async resetPassword(email: string) {
    const { supabase } = await import('./client-browser')
    const { error } = await supabase.auth.resetPasswordForEmail(email)

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true }
  },

  async confirmResetPassword(
    _email: string,
    _code: string,
    newPassword: string
  ) {
    const { supabase } = await import('./client-browser')
    const { error } = await supabase.auth.updateUser({ password: newPassword })

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true }
  },

  async getCurrentUser() {
    const { supabase } = await import('./client-browser')
    const {
      data: { user }
    } = await supabase.auth.getUser()

    if (!user) return undefined
    return supabaseUserToAuthUser(user)
  },

  async isAuthenticated(): Promise<boolean> {
    const user = await this.getCurrentUser()
    return !!user
  },

  async getAccessToken(): Promise<string | undefined> {
    const { supabase } = await import('./client-browser')
    const {
      data: { session }
    } = await supabase.auth.getSession()
    return session?.access_token
  },

  async updateEmail(newEmail: string) {
    const { supabase } = await import('./client-browser')
    const { error } = await supabase.auth.updateUser({ email: newEmail })

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true }
  },

  async updatePassword(
    newPassword: string,
    _options?: { oldPassword?: string }
  ) {
    const { supabase } = await import('./client-browser')
    const { error } = await supabase.auth.updateUser({ password: newPassword })

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true }
  }
}
