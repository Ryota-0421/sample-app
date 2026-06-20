'use server'

import {
  AFTER_SIGNIN_PATH,
  AFTER_SIGNOUT_PATH,
  AFTER_SIGNUP_PATH
} from '@/const/config'
import { $Enums } from '@prisma/client'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import {
  getCurrentUser,
  getSession,
  signOutServer,
  signInServer,
  signUpServer,
  updateEmailServer,
  updatePasswordServer,
  resetPasswordServer,
  type AuthUser
} from '~/lib/auth'
import { userService } from '~/server/service/user'
import { NEXT_PUBLIC_SITE_URL } from '~/util/env'

type EmailAndPassword = {
  email: string
  password: string
}

type SignupData = EmailAndPassword & {
  name: string
}

/**
 * サインアップ
 * Note: データベースユーザー作成はアプリ固有のロジックのため、Server Actionに残す
 * セキュリティ: role はサーバー側で 'USER' 強制。クライアントから ADMIN を渡されても無視する
 */
export const signup = async ({
  email,
  password,
  name
}: SignupData): Promise<{
  error?: string
}> => {
  const role: $Enums.Role = 'USER'
  try {
    const result = await signUpServer(email, password, {
      name,
      role,
      redirectTo: `${NEXT_PUBLIC_SITE_URL}/api/auth/supabase/callback`
    })

    if (!result.success) {
      return { error: result.error ?? 'サインアップに失敗しました' }
    }

    const userId = result.user?.id
    if (!userId) {
      return { error: 'userId is undefined' }
    }

    // tRPCを経由せずに直接Serviceを呼び出してユーザーを作成
    // signUp直後はセッションCookieが設定されていないため、認証不要の方法で作成する
    await userService.createWithSupabaseSync({
      id: userId,
      email: result.user?.email ?? email,
      name,
      role
    })
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error occurred'
    return { error: errorMessage }
  }
  redirect(AFTER_SIGNUP_PATH)
}

/**
 * サインイン
 */
export const signin = async ({
  email,
  password
}: EmailAndPassword): Promise<{
  error?: string
}> => {
  let isAdmin = false
  try {
    const result = await signInServer(email, password)

    if (!result.success) {
      return { error: result.error ?? 'サインインに失敗しました' }
    }

    // roleフィールドから直接管理者判定（asアサーション不要）
    isAdmin = result.user?.role === $Enums.Role.ADMIN
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error occurred'
    return { error: errorMessage }
  }

  // 管理者は管理画面へ、それ以外は通常のパスへリダイレクト
  redirect(isAdmin ? '/admin' : AFTER_SIGNIN_PATH)
}

/**
 * サインアウト
 */
export const signOut = async (): Promise<{
  error?: string
}> => {
  try {
    await signOutServer()
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error occurred'
    return { error: errorMessage }
  }
  redirect(AFTER_SIGNOUT_PATH)
}

/**
 * メールアドレス変更
 */
export const changeEmail = async (
  email: string
): Promise<{
  error?: string
}> => {
  try {
    const result = await updateEmailServer(email)
    if (!result.success) {
      return { error: result.error ?? 'メールアドレスの変更に失敗しました' }
    }
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error occurred'
    return { error: errorMessage }
  }
  return {}
}

/**
 * パスワード変更
 */
export const changePassword = async (
  password: string
): Promise<{
  error?: string
}> => {
  try {
    const result = await updatePasswordServer(password)
    if (!result.success) {
      return { error: result.error ?? 'パスワードの変更に失敗しました' }
    }
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error occurred'
    return { error: errorMessage }
  }
  return {}
}

/**
 * パスワードリセット
 * 抽象化層を使用（リダイレクトURLを渡す）
 */
export const resetPassword = async (
  email: string
): Promise<{
  error?: string
}> => {
  try {
    const result = await resetPasswordServer(
      email,
      `${NEXT_PUBLIC_SITE_URL}/reset-password`
    )
    if (!result.success) {
      return { error: result.error ?? 'パスワードリセットに失敗しました' }
    }
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error occurred'
    return { error: errorMessage }
  }
  return {}
}

// 内部実装 - 抽象化層を使用
const _checkAuthInternal = async (): Promise<{
  isAuthenticated: boolean
  isAdmin: boolean
  user: AuthUser | undefined
}> => {
  const session = await getSession()

  if (!session?.user)
    return { isAuthenticated: false, isAdmin: false, user: undefined }

  const isAdmin = session.user.role === $Enums.Role.ADMIN
  return { isAuthenticated: true, isAdmin, user: session.user }
}

// キャッシュ付きバージョン - 同一リクエスト内でキャッシュされる
export const checkAuth = cache(_checkAuthInternal)

// セキュアバージョン - 必ず検証（重要な操作で使用）
export const requireAuth = async (): Promise<{
  isAuthenticated: boolean
  isAdmin: boolean
  user: AuthUser | undefined
}> => {
  console.time('requireAuth')
  const user = await getCurrentUser()
  console.timeEnd('requireAuth')

  if (!user) return { isAuthenticated: false, isAdmin: false, user: undefined }

  const isAdmin = user.role === $Enums.Role.ADMIN
  return { isAuthenticated: true, isAdmin, user }
}
