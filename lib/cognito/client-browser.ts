'use client'

import { Amplify } from 'aws-amplify'
import {
  signIn,
  signUp,
  signOut,
  confirmSignUp,
  resetPassword,
  confirmResetPassword,
  getCurrentUser,
  fetchAuthSession,
  fetchUserAttributes,
  updateUserAttribute,
  updatePassword
} from 'aws-amplify/auth'
import { amplifyConfig, isCognitoConfigured } from './config'

// Amplify の初期化（クライアントサイドのみ）
if (typeof window !== 'undefined' && isCognitoConfigured) {
  Amplify.configure(amplifyConfig, { ssr: true })
}

export type SignInInput = {
  email: string
  password: string
}

export type SignUpInput = {
  email: string
  password: string
  name?: string
}

export type ConfirmSignUpInput = {
  email: string
  confirmationCode: string
}

export type ResetPasswordInput = {
  email: string
}

export type ConfirmResetPasswordInput = {
  email: string
  confirmationCode: string
  newPassword: string
}

/**
 * メールアドレスとパスワードでサインイン
 */
export async function cognitoSignIn({ email, password }: SignInInput) {
  const result = await signIn({
    username: email,
    password
  })
  return result
}

/**
 * 新規ユーザー登録
 */
export async function cognitoSignUp({ email, password, name }: SignUpInput) {
  const result = await signUp({
    username: email,
    password,
    options: {
      userAttributes: {
        email,
        ...(name ? { name } : {})
      }
    }
  })
  return result
}

/**
 * サインアップ確認（検証コード入力）
 */
export async function cognitoConfirmSignUp({
  email,
  confirmationCode
}: ConfirmSignUpInput) {
  const result = await confirmSignUp({
    username: email,
    confirmationCode
  })
  return result
}

/**
 * サインアウト
 */
export async function cognitoSignOut() {
  await signOut()
}

/**
 * パスワードリセット要求
 */
export async function cognitoResetPassword({ email }: ResetPasswordInput) {
  const result = await resetPassword({ username: email })
  return result
}

/**
 * パスワードリセット確認
 */
export async function cognitoConfirmResetPassword({
  email,
  confirmationCode,
  newPassword
}: ConfirmResetPasswordInput) {
  await confirmResetPassword({
    username: email,
    confirmationCode,
    newPassword
  })
}

/**
 * 現在のユーザーを取得
 */
export async function getCognitoCurrentUser() {
  try {
    const user = await getCurrentUser()
    return user
  } catch {
    return undefined
  }
}

/**
 * 認証セッションを取得
 */
export async function getCognitoAuthSession() {
  try {
    const session = await fetchAuthSession()
    return session
  } catch {
    return undefined
  }
}

/**
 * ユーザー属性を取得
 */
export async function getCognitoUserAttributes() {
  try {
    const attributes = await fetchUserAttributes()
    return attributes
  } catch {
    return undefined
  }
}

/**
 * アクセストークンを取得
 */
export async function getCognitoAccessToken(): Promise<string | undefined> {
  const session = await getCognitoAuthSession()
  return session?.tokens?.accessToken?.toString()
}

/**
 * ID トークンを取得
 */
export async function getCognitoIdToken(): Promise<string | undefined> {
  const session = await getCognitoAuthSession()
  return session?.tokens?.idToken?.toString()
}

/**
 * ユーザーが認証されているかどうかを確認
 */
export async function isCognitoAuthenticated(): Promise<boolean> {
  const user = await getCognitoCurrentUser()
  return !!user
}

export type UpdateEmailInput = {
  newEmail: string
}

export type UpdatePasswordInput = {
  newPassword: string
  oldPassword?: string
}

/**
 * メールアドレスを変更
 */
export async function cognitoUpdateEmail({ newEmail }: UpdateEmailInput) {
  const result = await updateUserAttribute({
    userAttribute: {
      attributeKey: 'email',
      value: newEmail
    }
  })
  return result
}

/**
 * パスワードを変更
 * Note: Cognitoは新旧パスワードが必要なので、oldPasswordが必要
 */
export async function cognitoUpdatePassword({
  newPassword,
  oldPassword = ''
}: UpdatePasswordInput) {
  await updatePassword({
    oldPassword,
    newPassword
  })
}
