/**
 * 認証プロバイダー共通の型定義
 * SupabaseとCognitoで共通して使用する型
 */

// 認証プロバイダーの種類
export type AuthProviderType = 'supabase' | 'cognito'

// 認証ユーザー（プロバイダー独立）
export type AuthUser = {
  id: string
  email?: string
  name?: string
  role?: string
  metadata?: Record<string, unknown>
}

// 認証セッション
export type AuthSession = {
  user: AuthUser
  accessToken: string
  idToken?: string
  expiresAt?: number
}

// サインイン結果
export type SignInResult = {
  success: boolean
  user?: AuthUser
  needsConfirmation?: boolean
  error?: string
}

// サインアップ結果
export type SignUpResult = {
  success: boolean
  user?: AuthUser
  needsConfirmation?: boolean
  error?: string
}

// パスワードリセット結果
export type ResetPasswordResult = {
  success: boolean
  error?: string
}

// メール変更結果
export type UpdateEmailResult = {
  success: boolean
  error?: string
}

// パスワード変更結果
export type UpdatePasswordResult = {
  success: boolean
  error?: string
}

// パスワード変更オプション（Cognito用）
export type UpdatePasswordOptions = {
  oldPassword?: string
}

// サインアップオプション
export type SignUpOptions = {
  name?: string
  role?: string
  redirectTo?: string
}

// サーバーサイド認証プロバイダーのインターフェース
export type AuthServerProvider = {
  // 現在のユーザーを取得（Cookie/Session経由）
  getCurrentUser: () => Promise<AuthUser | undefined>

  // 認証セッションを取得
  getSession: () => Promise<AuthSession | undefined>

  // アクセストークンを取得
  getAccessToken: () => Promise<string | undefined>

  // IDトークンを取得
  getIdToken: () => Promise<string | undefined>

  // Authorizationヘッダーからユーザーを取得（Nativeアプリ用）
  getUserFromAuthHeader: (
    authorizationHeader: string | undefined
  ) => Promise<AuthUser | undefined>

  // サインアウト（サーバーサイド）
  signOut: () => Promise<void>

  // サーバーサイドサインイン
  signIn: (email: string, password: string) => Promise<SignInResult>

  // サーバーサイドサインアップ
  signUp: (
    email: string,
    password: string,
    options?: SignUpOptions
  ) => Promise<SignUpResult>

  // サーバーサイドメール変更
  updateEmail: (newEmail: string) => Promise<UpdateEmailResult>

  // サーバーサイドパスワード変更
  updatePassword: (newPassword: string) => Promise<UpdatePasswordResult>

  // サーバーサイドパスワードリセット
  resetPassword: (
    email: string,
    redirectTo?: string
  ) => Promise<ResetPasswordResult>
}

// ブラウザサイド認証プロバイダーのインターフェース
export type AuthBrowserProvider = {
  // サインイン
  signIn: (email: string, password: string) => Promise<SignInResult>

  // サインアップ
  signUp: (
    email: string,
    password: string,
    name?: string
  ) => Promise<SignUpResult>

  // サインアップ確認（検証コード）
  confirmSignUp: (email: string, code: string) => Promise<SignUpResult>

  // サインアウト
  signOut: () => Promise<void>

  // パスワードリセット要求
  resetPassword: (email: string) => Promise<ResetPasswordResult>

  // パスワードリセット確認
  confirmResetPassword: (
    email: string,
    code: string,
    newPassword: string
  ) => Promise<ResetPasswordResult>

  // 現在のユーザーを取得
  getCurrentUser: () => Promise<AuthUser | undefined>

  // 認証状態を確認
  isAuthenticated: () => Promise<boolean>

  // アクセストークンを取得
  getAccessToken: () => Promise<string | undefined>

  // メールアドレス変更
  updateEmail: (newEmail: string) => Promise<UpdateEmailResult>

  // パスワード変更（Cognitoは旧パスワードが必要）
  updatePassword: (
    newPassword: string,
    options?: UpdatePasswordOptions
  ) => Promise<UpdatePasswordResult>
}
