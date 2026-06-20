import { useState, useEffect, useCallback } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { Alert } from 'react-native'
import { supabase } from '@/lib/supabase'

export type AuthError = {
  message: string
  code?: string
}

export type SignInData = {
  email: string
  password: string
}

export type SignUpData = {
  email: string
  password: string
  options?: {
    data?: {
      displayName?: string
    }
  }
}

export type ResetPasswordData = {
  email: string
}

export type UpdatePasswordData = {
  password: string
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState<AuthError | null>(null)

  // セッション状態の変更を監視
  useEffect(() => {
    // 初期セッションを取得
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setUser(session?.user ?? null)
      setLoading(false)
    })

    // セッション状態の変更を監視
    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      setUser(session?.user ?? null)
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  // エラーをクリア
  const clearError = () => setAuthError(null)

  // エラーハンドリング
  const handleAuthError = (error: AuthError): AuthError => {
    const authError: AuthError = {
      message: error.message || '認証エラーが発生しました',
      code: error.code
    }
    setAuthError(authError)
    return authError
  }

  // サインイン
  const signIn = async (
    data: SignInData
  ): Promise<{ error: AuthError | null }> => {
    try {
      setLoading(true)
      clearError()

      const { error } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password
      })

      if (error) {
        return { error: handleAuthError(error) }
      }

      return { error: null }
    } catch (error) {
      return { error: handleAuthError(error as AuthError) }
    } finally {
      setLoading(false)
    }
  }

  // サインアップ
  const signUp = async (
    data: SignUpData
  ): Promise<{ error: AuthError | null }> => {
    try {
      setLoading(true)
      clearError()

      const { error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: data.options
      })

      if (error) {
        return { error: handleAuthError(error) }
      }

      // サインアップ成功のアラート
      Alert.alert(
        '確認メールを送信しました',
        'メールアドレスを確認してアカウントを有効化してください。',
        [{ text: 'OK' }]
      )

      return { error: null }
    } catch (error) {
      return { error: handleAuthError(error as AuthError) }
    } finally {
      setLoading(false)
    }
  }

  // サインアウト
  const signOut = async (): Promise<{ error: AuthError | null }> => {
    try {
      setLoading(true)
      clearError()

      const { error } = await supabase.auth.signOut()

      if (error) {
        return { error: handleAuthError(error) }
      }

      return { error: null }
    } catch (error) {
      return { error: handleAuthError(error as AuthError) }
    } finally {
      setLoading(false)
    }
  }

  // パスワードリセット
  const resetPassword = async (
    data: ResetPasswordData
  ): Promise<{ error: AuthError | null }> => {
    try {
      setLoading(true)
      clearError()

      const { error } = await supabase.auth.resetPasswordForEmail(data.email, {
        redirectTo: 'your-app://reset-password'
      })

      if (error) {
        return { error: handleAuthError(error as AuthError) }
      }

      Alert.alert(
        'パスワードリセットメールを送信しました',
        'メールを確認してパスワードをリセットしてください。',
        [{ text: 'OK' }]
      )

      return { error: null }
    } catch (error) {
      return { error: handleAuthError(error as AuthError) }
    } finally {
      setLoading(false)
    }
  }

  // パスワード更新
  const updatePassword = async (
    data: UpdatePasswordData
  ): Promise<{ error: AuthError | null }> => {
    try {
      setLoading(true)
      clearError()

      const { error } = await supabase.auth.updateUser({
        password: data.password
      })

      if (error) {
        return { error: handleAuthError(error) }
      }

      Alert.alert('パスワードを更新しました', '', [{ text: 'OK' }])

      return { error: null }
    } catch (error) {
      return { error: handleAuthError(error as AuthError) }
    } finally {
      setLoading(false)
    }
  }

  // プロフィール更新
  const updateProfile = async (data: {
    displayName?: string
  }): Promise<{
    error: AuthError | null
  }> => {
    try {
      setLoading(true)
      clearError()

      const { error } = await supabase.auth.updateUser({
        data: data
      })

      if (error) {
        return { error: handleAuthError(error) }
      }

      return { error: null }
    } catch (error) {
      return { error: handleAuthError(error as AuthError) }
    } finally {
      setLoading(false)
    }
  }

  // セッション更新
  const refreshSession = async (): Promise<{ error: AuthError | null }> => {
    try {
      setLoading(true)
      clearError()

      const { error } = await supabase.auth.refreshSession()

      if (error) {
        return { error: handleAuthError(error) }
      }

      return { error: null }
    } catch (error) {
      return { error: handleAuthError(error as AuthError) }
    } finally {
      setLoading(false)
    }
  }

  // 認証状態のチェック
  const isAuthenticated = !!user && !!session
  const isEmailConfirmed = user?.email_confirmed_at !== null

  return {
    // 状態
    user,
    session,
    loading,
    authError,
    isAuthenticated,
    isEmailConfirmed,

    // メソッド
    signIn,
    signUp,
    signOut,
    resetPassword,
    updatePassword,
    updateProfile,
    refreshSession,
    clearError,

    // Supabaseクライアント（必要に応じて直接使用）
    supabase
  }
}

// Supabaseクライアントを外部からも使用可能にする
export { supabase }

// エラーハンドリング用フック
export function useErrorHandler() {
  const handleError = useCallback((error: unknown, customMessage?: string) => {
    console.error('Error occurred:', error)
    Alert.alert('エラー', customMessage || 'エラーが発生しました')
  }, [])

  return { handleError }
}
