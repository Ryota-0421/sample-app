/**
 * 認証プロバイダー抽象化層 - サーバーサイド
 *
 * サーバーコンポーネント・Server Actionsからはこのファイルをインポート
 */
import { AUTH_PROVIDER } from './config'
import type {
  AuthProviderType,
  AuthServerProvider,
  SignUpOptions
} from './types'

export type {
  AuthProviderType,
  AuthUser,
  AuthSession,
  AuthServerProvider,
  SignInResult,
  SignUpResult,
  ResetPasswordResult,
  UpdateEmailResult,
  UpdatePasswordResult,
  SignUpOptions
} from './types'

export { AUTH_PROVIDER } from './config'

// サーバーサイドプロバイダーを取得
export const getAuthServer = async (): Promise<AuthServerProvider> => {
  if ((AUTH_PROVIDER as AuthProviderType) === 'cognito') {
    const { cognitoServerProvider } = await import('~/lib/cognito/auth')
    return cognitoServerProvider
  }
  const { supabaseServerProvider } = await import('~/lib/supabase/auth')
  return supabaseServerProvider
}

// ============================================
// ショートカット関数
// ============================================

export const getCurrentUser = async () => {
  const provider = await getAuthServer()
  return provider.getCurrentUser()
}

export const getSession = async () => {
  const provider = await getAuthServer()
  return provider.getSession()
}

export const getAccessToken = async () => {
  const provider = await getAuthServer()
  return provider.getAccessToken()
}

export const getUserFromAuthHeader = async (
  authorizationHeader: string | undefined
) => {
  const provider = await getAuthServer()
  return provider.getUserFromAuthHeader(authorizationHeader)
}

export const signOutServer = async () => {
  const provider = await getAuthServer()
  return provider.signOut()
}

export const signInServer = async (email: string, password: string) => {
  const provider = await getAuthServer()
  return provider.signIn(email, password)
}

export const signUpServer = async (
  email: string,
  password: string,
  options?: SignUpOptions
) => {
  const provider = await getAuthServer()
  return provider.signUp(email, password, options)
}

export const updateEmailServer = async (newEmail: string) => {
  const provider = await getAuthServer()
  return provider.updateEmail(newEmail)
}

export const updatePasswordServer = async (newPassword: string) => {
  const provider = await getAuthServer()
  return provider.updatePassword(newPassword)
}

export const resetPasswordServer = async (
  email: string,
  redirectTo?: string
) => {
  const provider = await getAuthServer()
  return provider.resetPassword(email, redirectTo)
}
