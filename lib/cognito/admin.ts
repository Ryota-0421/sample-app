/**
 * Cognito Admin API クライアント
 *
 * サーバーサイドでのみ使用するAdmin API操作
 * ECS Task RoleまたはIAM認証情報で認証
 */
import {
  CognitoIdentityProviderClient,
  AdminInitiateAuthCommand,
  AdminCreateUserCommand,
  AdminSetUserPasswordCommand,
  AdminUpdateUserAttributesCommand,
  AdminGetUserCommand,
  AdminDeleteUserCommand,
  AdminResetUserPasswordCommand,
  type AuthenticationResultType,
  type AttributeType
} from '@aws-sdk/client-cognito-identity-provider'
import { fromSSO } from '@aws-sdk/credential-providers'
import {
  NEXT_PUBLIC_COGNITO_USER_POOL_ID,
  NEXT_PUBLIC_COGNITO_CLIENT_ID,
  NEXT_PUBLIC_COGNITO_REGION
} from '~/util/env'

// AWS_PROFILE 環境変数からプロファイル名を取得
const awsProfile = process.env.AWS_PROFILE

// Cognito Admin API クライアント
// ローカル開発: SSO プロファイルを使用
// ECS/Lambda: IAM Role を自動取得
const client = new CognitoIdentityProviderClient({
  region: NEXT_PUBLIC_COGNITO_REGION,
  // SSO プロファイルが指定されている場合のみ credentials を設定
  ...(awsProfile && {
    credentials: fromSSO({ profile: awsProfile })
  })
})

// Admin API 認証結果の型
export type AdminAuthResult = {
  success: boolean
  authResult?: AuthenticationResultType
  error?: string
}

// Admin ユーザー情報の型
export type AdminUserInfo = {
  username: string
  email?: string
  name?: string
  role?: string
  enabled: boolean
  userStatus?: string
  attributes: Record<string, string>
}

/**
 * Admin API でサインイン（ADMIN_USER_PASSWORD_AUTH）
 */
export async function adminSignIn(
  email: string,
  password: string
): Promise<AdminAuthResult> {
  try {
    const command = new AdminInitiateAuthCommand({
      UserPoolId: NEXT_PUBLIC_COGNITO_USER_POOL_ID,
      ClientId: NEXT_PUBLIC_COGNITO_CLIENT_ID,
      AuthFlow: 'ADMIN_USER_PASSWORD_AUTH',
      AuthParameters: {
        USERNAME: email,
        PASSWORD: password
      }
    })

    const response = await client.send(command)

    if (!response.AuthenticationResult) {
      // チャレンジが必要な場合など
      if (response.ChallengeName) {
        return {
          success: false,
          error: `認証チャレンジが必要です: ${response.ChallengeName}`
        }
      }
      return {
        success: false,
        error: '認証結果を取得できませんでした'
      }
    }

    return {
      success: true,
      authResult: response.AuthenticationResult
    }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'サインインに失敗しました'
    return { success: false, error: message }
  }
}

/**
 * Admin API でユーザーを作成
 * AdminCreateUser + AdminSetUserPassword で即時利用可能なユーザーを作成
 */
export async function adminCreateUser(
  email: string,
  password: string,
  options?: { name?: string; suppressEmail?: boolean }
): Promise<{ success: boolean; username?: string; error?: string }> {
  try {
    const userAttributes: AttributeType[] = [
      { Name: 'email', Value: email },
      { Name: 'email_verified', Value: 'true' }
    ]

    if (options?.name) {
      userAttributes.push({ Name: 'name', Value: options.name })
    }

    // Note: roleはPrisma DBで管理するため、Cognitoには保存しない

    // ユーザー作成
    const createCommand = new AdminCreateUserCommand({
      UserPoolId: NEXT_PUBLIC_COGNITO_USER_POOL_ID,
      Username: email,
      UserAttributes: userAttributes,
      MessageAction: options?.suppressEmail ? 'SUPPRESS' : undefined,
      TemporaryPassword: password // 一時パスワードとして設定
    })

    const createResponse = await client.send(createCommand)
    const username = createResponse.User?.Username

    if (!username) {
      return { success: false, error: 'ユーザー作成に失敗しました' }
    }

    // 永続パスワードを設定（FORCE_CHANGE_PASSWORD状態を解除）
    const setPasswordCommand = new AdminSetUserPasswordCommand({
      UserPoolId: NEXT_PUBLIC_COGNITO_USER_POOL_ID,
      Username: username,
      Password: password,
      Permanent: true
    })

    await client.send(setPasswordCommand)

    return { success: true, username }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'ユーザー作成に失敗しました'
    return { success: false, error: message }
  }
}

/**
 * Admin API でメールアドレスを更新
 */
export async function adminUpdateEmail(
  username: string,
  newEmail: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const command = new AdminUpdateUserAttributesCommand({
      UserPoolId: NEXT_PUBLIC_COGNITO_USER_POOL_ID,
      Username: username,
      UserAttributes: [
        { Name: 'email', Value: newEmail },
        { Name: 'email_verified', Value: 'true' }
      ]
    })

    await client.send(command)
    return { success: true }
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'メールアドレスの更新に失敗しました'
    return { success: false, error: message }
  }
}

/**
 * Admin API でパスワードを設定
 */
export async function adminSetPassword(
  username: string,
  newPassword: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const command = new AdminSetUserPasswordCommand({
      UserPoolId: NEXT_PUBLIC_COGNITO_USER_POOL_ID,
      Username: username,
      Password: newPassword,
      Permanent: true
    })

    await client.send(command)
    return { success: true }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'パスワードの設定に失敗しました'
    return { success: false, error: message }
  }
}

/**
 * Admin API でユーザー情報を取得
 */
export async function adminGetUser(
  username: string
): Promise<{ success: boolean; user?: AdminUserInfo; error?: string }> {
  try {
    const command = new AdminGetUserCommand({
      UserPoolId: NEXT_PUBLIC_COGNITO_USER_POOL_ID,
      Username: username
    })

    const response = await client.send(command)

    const attributes: Record<string, string> = {}
    for (const attr of response.UserAttributes ?? []) {
      if (attr.Name && attr.Value) {
        attributes[attr.Name] = attr.Value
      }
    }

    const user: AdminUserInfo = {
      username: response.Username ?? username,
      email: attributes.email,
      name: attributes.name,
      role: attributes['custom:role'],
      enabled: response.Enabled ?? false,
      userStatus: response.UserStatus,
      attributes
    }

    return { success: true, user }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'ユーザー取得に失敗しました'
    return { success: false, error: message }
  }
}

/**
 * Admin API でユーザーを削除
 */
export async function adminDeleteUser(
  username: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const command = new AdminDeleteUserCommand({
      UserPoolId: NEXT_PUBLIC_COGNITO_USER_POOL_ID,
      Username: username
    })

    await client.send(command)
    return { success: true }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'ユーザー削除に失敗しました'
    return { success: false, error: message }
  }
}

/**
 * Admin API でユーザー属性を更新
 */
export async function adminUpdateUserAttributes(
  username: string,
  attributes: Record<string, string>
): Promise<{ success: boolean; error?: string }> {
  try {
    const userAttributes: AttributeType[] = Object.entries(attributes).map(
      ([key, value]) => ({
        Name: key,
        Value: value
      })
    )

    const command = new AdminUpdateUserAttributesCommand({
      UserPoolId: NEXT_PUBLIC_COGNITO_USER_POOL_ID,
      Username: username,
      UserAttributes: userAttributes
    })

    await client.send(command)
    return { success: true }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : '属性の更新に失敗しました'
    return { success: false, error: message }
  }
}

/**
 * Admin API でパスワードリセットメールを送信
 * SESが設定されている場合、ユーザーにパスワードリセット用の一時パスワードがメールで送信される
 */
export async function adminResetUserPassword(
  username: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const command = new AdminResetUserPasswordCommand({
      UserPoolId: NEXT_PUBLIC_COGNITO_USER_POOL_ID,
      Username: username
    })

    await client.send(command)
    return { success: true }
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'パスワードリセットに失敗しました'
    return { success: false, error: message }
  }
}
