/**
 * 認証プロバイダー抽象化層 - ブラウザサイド
 *
 * クライアントコンポーネントからはこのファイルをインポート
 */
import { AUTH_PROVIDER } from './config'
import type { AuthProviderType, AuthBrowserProvider } from './types'

export type {
  AuthProviderType,
  AuthUser,
  AuthSession,
  AuthBrowserProvider,
  SignInResult,
  SignUpResult,
  ResetPasswordResult,
  UpdateEmailResult,
  UpdatePasswordResult,
  UpdatePasswordOptions
} from './types'

export { AUTH_PROVIDER } from './config'

// ブラウザサイドプロバイダーを取得
export const getAuthBrowser = async (): Promise<AuthBrowserProvider> => {
  if ((AUTH_PROVIDER as AuthProviderType) === 'cognito') {
    const { cognitoBrowserProvider } = await import(
      '~/lib/cognito/auth-browser'
    )
    return cognitoBrowserProvider
  }
  const { supabaseBrowserProvider } = await import(
    '~/lib/supabase/auth-browser'
  )
  return supabaseBrowserProvider
}

// ============================================
// ショートカット関数
// ============================================

export const signIn = async (email: string, password: string) => {
  const provider = await getAuthBrowser()
  return provider.signIn(email, password)
}

export const signUp = async (
  email: string,
  password: string,
  name?: string
) => {
  const provider = await getAuthBrowser()
  return provider.signUp(email, password, name)
}

export const confirmSignUp = async (email: string, code: string) => {
  const provider = await getAuthBrowser()
  return provider.confirmSignUp(email, code)
}

export const signOut = async () => {
  const provider = await getAuthBrowser()
  return provider.signOut()
}

export const resetPassword = async (email: string) => {
  const provider = await getAuthBrowser()
  return provider.resetPassword(email)
}

export const confirmResetPassword = async (
  email: string,
  code: string,
  newPassword: string
) => {
  const provider = await getAuthBrowser()
  return provider.confirmResetPassword(email, code, newPassword)
}

export const getCurrentUserBrowser = async () => {
  const provider = await getAuthBrowser()
  return provider.getCurrentUser()
}

export const isAuthenticated = async () => {
  const provider = await getAuthBrowser()
  return provider.isAuthenticated()
}

export const getAccessToken = async () => {
  const provider = await getAuthBrowser()
  return provider.getAccessToken()
}

export const updateEmail = async (newEmail: string) => {
  const provider = await getAuthBrowser()
  return provider.updateEmail(newEmail)
}

export const updatePassword = async (
  newPassword: string,
  options?: { oldPassword?: string }
) => {
  const provider = await getAuthBrowser()
  return provider.updatePassword(newPassword, options)
}
