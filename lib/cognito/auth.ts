/**
 * Cognito認証プロバイダー - サーバーサイド実装
 *
 * Admin APIを使用してサーバーサイドでの認証操作をサポート
 */
import type {
  AuthServerProvider,
  AuthUser,
  AuthSession,
  SignInResult,
  SignUpResult,
  ResetPasswordResult,
  UpdateEmailResult,
  UpdatePasswordResult,
  SignUpOptions
} from '~/lib/auth/types'

// Cognitoクッキー名の定数
const COGNITO_COOKIE_NAMES = {
  idToken: 'cognito-id-token',
  accessToken: 'cognito-access-token',
  refreshToken: 'cognito-refresh-token'
} as const

// セキュアなクッキー設定を生成
const createCookieOptions = (maxAge: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge
})

// JWTペイロードからユーザー情報を抽出するヘルパー
function extractUserFromIdToken(idToken: string): AuthUser | undefined {
  try {
    const parts = idToken.split('.')
    if (parts.length !== 3) return undefined

    const payload = JSON.parse(
      Buffer.from(parts[1], 'base64').toString('utf-8')
    ) as Record<string, unknown>

    return {
      id: typeof payload.sub === 'string' ? payload.sub : '',
      email: typeof payload.email === 'string' ? payload.email : undefined,
      name:
        typeof payload.name === 'string'
          ? payload.name
          : typeof payload['cognito:username'] === 'string'
            ? payload['cognito:username']
            : undefined,
      role:
        typeof payload['custom:role'] === 'string'
          ? payload['custom:role']
          : undefined,
      metadata: payload as Record<string, unknown>
    }
  } catch {
    return undefined
  }
}

export const cognitoServerProvider: AuthServerProvider = {
  async getCurrentUser(): Promise<AuthUser | undefined> {
    // まずカスタムクッキーからトークンを確認（Admin API経由のサインイン用）
    const { cookies } = await import('next/headers')
    const cookieStore = await cookies()
    const idToken = cookieStore.get(COGNITO_COOKIE_NAMES.idToken)?.value

    if (idToken) {
      // IDトークンからユーザー情報を抽出
      const user = extractUserFromIdToken(idToken)
      if (user) return user
    }

    // フォールバック: Amplify経由のセッションを確認
    const { getCurrentCognitoUser } = await import('./client')
    const cognitoUser = await getCurrentCognitoUser()

    if (!cognitoUser) return undefined

    return {
      id: cognitoUser.userId,
      email: cognitoUser.signInDetails?.loginId ?? '',
      name: cognitoUser.username,
      role: undefined,
      metadata: {}
    }
  },

  async getSession(): Promise<AuthSession | undefined> {
    // まずカスタムクッキーからトークンを確認
    const { cookies } = await import('next/headers')
    const cookieStore = await cookies()
    const idToken = cookieStore.get(COGNITO_COOKIE_NAMES.idToken)?.value
    const accessToken = cookieStore.get(COGNITO_COOKIE_NAMES.accessToken)?.value

    if (idToken && accessToken) {
      const user = extractUserFromIdToken(idToken)
      if (user) {
        return {
          user,
          accessToken,
          idToken,
          expiresAt: undefined
        }
      }
    }

    // フォールバック: Amplify経由のセッションを確認
    const { getCurrentCognitoUser, getAuthSession } = await import('./client')
    const [cognitoUser, session] = await Promise.all([
      getCurrentCognitoUser(),
      getAuthSession()
    ])

    if (!cognitoUser || !session) return undefined

    return {
      user: {
        id: cognitoUser.userId,
        email: cognitoUser.signInDetails?.loginId ?? '',
        name: cognitoUser.username,
        role: undefined,
        metadata: {}
      },
      accessToken: session.tokens?.accessToken?.toString() ?? '',
      idToken: session.tokens?.idToken?.toString(),
      expiresAt: undefined
    }
  },

  async getAccessToken(): Promise<string | undefined> {
    // まずカスタムクッキーから取得
    const { cookies } = await import('next/headers')
    const cookieStore = await cookies()
    const accessToken = cookieStore.get(COGNITO_COOKIE_NAMES.accessToken)?.value
    if (accessToken) return accessToken

    // フォールバック: Amplify経由
    const { getAccessToken } = await import('./client')
    return getAccessToken()
  },

  async getIdToken(): Promise<string | undefined> {
    // まずカスタムクッキーから取得
    const { cookies } = await import('next/headers')
    const cookieStore = await cookies()
    const idToken = cookieStore.get(COGNITO_COOKIE_NAMES.idToken)?.value
    if (idToken) return idToken

    // フォールバック: Amplify経由
    const { getIdToken } = await import('./client')
    return getIdToken()
  },

  async getUserFromAuthHeader(
    authorizationHeader: string | undefined
  ): Promise<AuthUser | undefined> {
    const { getUserFromAuthorizationHeader } = await import('./client')
    const user = await getUserFromAuthorizationHeader(authorizationHeader)

    if (!user) return undefined

    return {
      id: user.userId,
      email: user.signInDetails?.loginId ?? '',
      name: user.username,
      role: undefined,
      metadata: {}
    }
  },

  async signOut(): Promise<void> {
    // カスタムクッキーを削除
    const { cookies } = await import('next/headers')
    const cookieStore = await cookies()
    cookieStore.delete(COGNITO_COOKIE_NAMES.idToken)
    cookieStore.delete(COGNITO_COOKIE_NAMES.accessToken)
    cookieStore.delete(COGNITO_COOKIE_NAMES.refreshToken)

    // Amplifyのクッキーも削除
    const { cognitoServerSignOut } = await import('./client')
    await cognitoServerSignOut()
  },

  async signIn(email: string, password: string): Promise<SignInResult> {
    const { adminSignIn } = await import('~/lib/cognito/admin')

    const result = await adminSignIn(email, password)

    if (!result.success) {
      return { success: false, error: result.error }
    }

    // IDトークンからユーザー情報を抽出
    const idToken = result.authResult?.IdToken
    const accessToken = result.authResult?.AccessToken
    const refreshToken = result.authResult?.RefreshToken
    const expiresIn = result.authResult?.ExpiresIn ?? 3600

    if (!idToken || !accessToken) {
      return { success: false, error: 'トークンを取得できませんでした' }
    }

    const user = extractUserFromIdToken(idToken)

    // トークンをクッキーに保存（サーバーサイドセッション管理用）
    const { cookies } = await import('next/headers')
    const cookieStore = await cookies()
    const cookieOptions = createCookieOptions(expiresIn)

    cookieStore.set(COGNITO_COOKIE_NAMES.idToken, idToken, cookieOptions)
    cookieStore.set(
      COGNITO_COOKIE_NAMES.accessToken,
      accessToken,
      cookieOptions
    )
    if (refreshToken) {
      const refreshCookieOptions = createCookieOptions(30 * 24 * 60 * 60) // 30日間
      cookieStore.set(
        COGNITO_COOKIE_NAMES.refreshToken,
        refreshToken,
        refreshCookieOptions
      )
    }

    return {
      success: true,
      user
    }
  },

  async signUp(
    email: string,
    password: string,
    options?: SignUpOptions
  ): Promise<SignUpResult> {
    const { adminCreateUser } = await import('~/lib/cognito/admin')

    // roleはPrisma DBで管理するため、Cognitoには渡さない
    const createResult = await adminCreateUser(email, password, {
      name: options?.name
    })

    if (!createResult.success) {
      return { success: false, error: createResult.error }
    }

    // サインアップ後、自動的にサインインしてCookieを設定
    const signInResult = await this.signIn(email, password)

    if (!signInResult.success) {
      return {
        success: false,
        error: 'ユーザー作成は成功しましたが、サインインに失敗しました'
      }
    }

    return {
      success: true,
      user: signInResult.user ?? {
        id: createResult.username ?? email,
        email,
        name: options?.name,
        role: options?.role,
        metadata: {}
      }
    }
  },

  async updateEmail(newEmail: string): Promise<UpdateEmailResult> {
    // 現在のユーザーを取得
    const currentUser = await this.getCurrentUser()
    if (!currentUser) {
      return { success: false, error: 'ユーザーが認証されていません' }
    }

    const { adminUpdateEmail } = await import('~/lib/cognito/admin')

    // Cognitoではsub（ユーザーID）をusernameとして使用可能
    // メールアドレス変更後もユーザーIDは変わらないため、IDを使用
    const result = await adminUpdateEmail(currentUser.id, newEmail)

    return result
  },

  async updatePassword(newPassword: string): Promise<UpdatePasswordResult> {
    // 現在のユーザーを取得
    const currentUser = await this.getCurrentUser()
    if (!currentUser) {
      return { success: false, error: 'ユーザーが認証されていません' }
    }

    const { adminSetPassword } = await import('~/lib/cognito/admin')

    // Cognitoではsub（ユーザーID）をusernameとして使用可能
    // メールアドレス変更後もユーザーIDは変わらないため、IDを使用
    const result = await adminSetPassword(currentUser.id, newPassword)

    return result
  },

  async resetPassword(
    email: string,
    _redirectTo?: string
  ): Promise<ResetPasswordResult> {
    const { adminResetUserPassword } = await import('~/lib/cognito/admin')

    // Admin API でパスワードリセットメールを送信
    // SES が設定されている場合、ユーザーに一時パスワードがメールで送信される
    const result = await adminResetUserPassword(email)

    return result
  }
}
