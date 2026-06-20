/**
 * 認証プロバイダー抽象化層 - メインエントリポイント
 *
 * 推奨インポート:
 * - サーバーコンポーネント/Server Actions: ~/lib/auth (または ~/lib/auth/server)
 * - クライアントコンポーネント: ~/lib/auth/browser
 *
 * 後方互換性のため、このファイルはサーバーサイド関数をエクスポートします。
 */

// サーバーサイドエクスポート
export {
  AUTH_PROVIDER,
  getAuthServer,
  getCurrentUser,
  getSession,
  getAccessToken,
  getUserFromAuthHeader,
  signOutServer,
  signInServer,
  signUpServer,
  updateEmailServer,
  updatePasswordServer,
  resetPasswordServer
} from './server'

// 型エクスポート
export type {
  AuthProviderType,
  AuthUser,
  AuthSession,
  AuthServerProvider,
  AuthBrowserProvider,
  SignInResult,
  SignUpResult,
  ResetPasswordResult,
  UpdateEmailResult,
  UpdatePasswordResult,
  SignUpOptions
} from './types'
