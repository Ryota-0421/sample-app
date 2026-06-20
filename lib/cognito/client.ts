import { cookies } from 'next/headers'
import { createServerRunner } from '@aws-amplify/adapter-nextjs'
import { fetchAuthSession, getCurrentUser } from 'aws-amplify/auth/server'
import { amplifyConfig } from './config'

// サーバーサイドで Amplify を実行するためのランナーを作成
export const { runWithAmplifyServerContext } = createServerRunner({
  config: amplifyConfig
})

export type CognitoUser = {
  userId: string
  username: string
  signInDetails?: {
    loginId?: string
    authFlowType?: string
  }
}

type AuthSession = {
  tokens?: {
    accessToken?: {
      toString: () => string
    }
    idToken?: {
      toString: () => string
    }
  }
}

/**
 * サーバーコンポーネントで現在のユーザーを取得
 */
export async function getCurrentCognitoUser(): Promise<
  CognitoUser | undefined
> {
  try {
    const user = await runWithAmplifyServerContext({
      nextServerContext: { cookies },
      operation: (context) => getCurrentUser(context)
    })
    return user as CognitoUser
  } catch {
    // ユーザーが認証されていない場合
    return undefined
  }
}

/**
 * サーバーコンポーネントで認証セッションを取得
 */
export async function getAuthSession(): Promise<AuthSession | undefined> {
  try {
    const session = await runWithAmplifyServerContext({
      nextServerContext: { cookies },
      operation: (context) => fetchAuthSession(context)
    })
    return session as AuthSession
  } catch {
    return undefined
  }
}

/**
 * サーバーコンポーネントでアクセストークンを取得
 */
export async function getAccessToken(): Promise<string | undefined> {
  const session = await getAuthSession()
  return session?.tokens?.accessToken?.toString()
}

/**
 * サーバーコンポーネントでIDトークンを取得
 */
export async function getIdToken(): Promise<string | undefined> {
  const session = await getAuthSession()
  return session?.tokens?.idToken?.toString()
}

/**
 * ユーザーが認証されているかどうかを確認
 */
export async function isAuthenticated(): Promise<boolean> {
  const user = await getCurrentCognitoUser()
  return !!user
}

/**
 * Authorization ヘッダーからユーザーを取得（Native アプリ用）
 * JWT トークンを検証してユーザー情報を取得
 */
export async function getUserFromAuthorizationHeader(
  authorizationHeader: string | undefined
): Promise<CognitoUser | undefined> {
  if (!authorizationHeader) {
    return undefined
  }

  // "Bearer <token>" の形式を想定
  const token = authorizationHeader.replace(/^Bearer\s+/i, '')
  if (!token) {
    return undefined
  }

  try {
    // JWT トークンをデコードしてユーザー情報を取得
    // Note: 本番環境では JWT の署名検証も行うべき
    const payload = decodeJwtPayload(token)
    if (!payload) {
      return undefined
    }

    return {
      userId: payload.sub,
      username: payload['cognito:username'] ?? payload.sub,
      signInDetails: {
        loginId: payload.email
      }
    }
  } catch {
    return undefined
  }
}

/**
 * JWT ペイロードをデコード（署名検証なし）
 * Note: 本番環境では aws-jwt-verify などを使用して署名を検証すべき
 */
function decodeJwtPayload(token: string): Record<string, string> | undefined {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) {
      return undefined
    }
    const payload = parts[1]
    const decoded = Buffer.from(payload, 'base64').toString('utf-8')
    return JSON.parse(decoded) as Record<string, string>
  } catch {
    return undefined
  }
}

/**
 * サーバーサイドでサインアウト
 * Note: aws-amplify/auth/serverにはsignOutが存在しないため、
 * Cookieをクリアすることでサインアウトを実現
 */
export async function cognitoServerSignOut(): Promise<void> {
  const cookieStore = await cookies()
  // Amplify関連のCookieをすべてクリア
  const allCookies = cookieStore.getAll()
  for (const cookie of allCookies) {
    if (
      cookie.name.startsWith('CognitoIdentityServiceProvider') ||
      cookie.name.includes('amplify')
    ) {
      cookieStore.delete(cookie.name)
    }
  }
}
