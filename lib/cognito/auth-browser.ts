/**
 * Cognito認証プロバイダー - ブラウザサイド実装
 */
import type {
  AuthBrowserProvider,
  AuthUser,
  SignInResult,
  SignUpResult,
  ResetPasswordResult,
  UpdateEmailResult,
  UpdatePasswordResult,
  UpdatePasswordOptions
} from '~/lib/auth/types'

const extractRole = (
  attributes?: Record<string, string | undefined>
): string | undefined => {
  if (!attributes) return undefined
  const role = attributes['custom:role'] ?? attributes.role
  return typeof role === 'string' ? role : undefined
}

export const cognitoBrowserProvider: AuthBrowserProvider = {
  async signIn(email: string, password: string): Promise<SignInResult> {
    const { cognitoSignIn, getCognitoCurrentUser, getCognitoUserAttributes } =
      await import('./client-browser')

    try {
      const result = await cognitoSignIn({ email, password })

      if (result.nextStep?.signInStep === 'CONFIRM_SIGN_UP') {
        return { success: false, needsConfirmation: true }
      }

      if (!result.isSignedIn) {
        return { success: false, error: 'サインインに失敗しました' }
      }

      const user = await getCognitoCurrentUser()
      const attributes = await getCognitoUserAttributes()

      return {
        success: true,
        user: user
          ? {
              id: user.userId,
              email,
              name: user.username,
              role: extractRole(attributes),
              metadata: attributes ?? {}
            }
          : undefined
      }
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error ? error.message : 'サインインに失敗しました'
      }
    }
  },

  async signUp(
    email: string,
    password: string,
    name?: string
  ): Promise<SignUpResult> {
    const { cognitoSignUp } = await import('./client-browser')

    try {
      const result = await cognitoSignUp({ email, password, name })

      if (result.nextStep?.signUpStep === 'CONFIRM_SIGN_UP') {
        return { success: true, needsConfirmation: true }
      }

      return {
        success: true,
        user: result.userId
          ? {
              id: result.userId,
              email,
              name,
              role: undefined,
              metadata: {}
            }
          : undefined
      }
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error ? error.message : 'サインアップに失敗しました'
      }
    }
  },

  async confirmSignUp(email: string, code: string): Promise<SignUpResult> {
    const { cognitoConfirmSignUp } = await import('./client-browser')

    try {
      await cognitoConfirmSignUp({ email, confirmationCode: code })
      return { success: true }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : '確認に失敗しました'
      }
    }
  },

  async signOut(): Promise<void> {
    const { cognitoSignOut } = await import('./client-browser')
    await cognitoSignOut()
  },

  async resetPassword(email: string): Promise<ResetPasswordResult> {
    const { cognitoResetPassword } = await import('./client-browser')

    try {
      await cognitoResetPassword({ email })
      return { success: true }
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : 'パスワードリセットに失敗しました'
      }
    }
  },

  async confirmResetPassword(
    email: string,
    code: string,
    newPassword: string
  ): Promise<ResetPasswordResult> {
    const { cognitoConfirmResetPassword } = await import('./client-browser')

    try {
      await cognitoConfirmResetPassword({
        email,
        confirmationCode: code,
        newPassword
      })
      return { success: true }
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : 'パスワードリセット確認に失敗しました'
      }
    }
  },

  async getCurrentUser(): Promise<AuthUser | undefined> {
    const { getCognitoCurrentUser, getCognitoUserAttributes } = await import(
      './client-browser'
    )

    try {
      const user = await getCognitoCurrentUser()
      if (!user) return undefined

      const attributes = await getCognitoUserAttributes()

      return {
        id: user.userId,
        email: attributes?.email ?? '',
        name: attributes?.name ?? user.username,
        role: extractRole(attributes),
        metadata: attributes ?? {}
      }
    } catch {
      return undefined
    }
  },

  async isAuthenticated(): Promise<boolean> {
    const { isCognitoAuthenticated } = await import('./client-browser')
    return isCognitoAuthenticated()
  },

  async getAccessToken(): Promise<string | undefined> {
    const { getCognitoAccessToken } = await import('./client-browser')
    return getCognitoAccessToken()
  },

  async updateEmail(newEmail: string): Promise<UpdateEmailResult> {
    const { cognitoUpdateEmail } = await import('./client-browser')

    try {
      await cognitoUpdateEmail({ newEmail })
      return { success: true }
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : 'メールアドレスの変更に失敗しました'
      }
    }
  },

  async updatePassword(
    newPassword: string,
    options?: UpdatePasswordOptions
  ): Promise<UpdatePasswordResult> {
    const { cognitoUpdatePassword } = await import('./client-browser')

    if (!options?.oldPassword) {
      return {
        success: false,
        error: 'Cognitoでは旧パスワードが必要です'
      }
    }

    try {
      await cognitoUpdatePassword({
        newPassword,
        oldPassword: options.oldPassword
      })
      return { success: true }
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : 'パスワードの変更に失敗しました'
      }
    }
  }
}
