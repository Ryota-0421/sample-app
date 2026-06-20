import {
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY,
  NEXT_PUBLIC_SUPABASE_URL
} from '~/util/env'
import { cookies } from 'next/headers'
import { CookieOptionsBase } from '../cookie'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import type { User } from '@supabase/supabase-js'

type SetCookieArgs = {
  name: string
  value: string
  options: CookieOptions
}

export async function createClient(isServerAction = false) {
  const cookiesStore = await cookies()

  return createServerClient(
    NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY,
    {
      cookies: {
        async getAll() {
          return cookiesStore.getAll()
        },
        async setAll(cookiesToSet: SetCookieArgs[]) {
          try {
            // Server Actionsやルートハンドラー以外ではクッキーの設定をスキップ
            if (!isServerAction) return

            for (const cookie of cookiesToSet) {
              cookiesStore.set(cookie.name, cookie.value, cookie.options)
            }
          } catch (_error) {
            // エラーをコンソールに出さない（開発時のノイズを減らす）
            // console.warn('Cookie could not be set:', error)
          }
        }
      },
      cookieOptions: CookieOptionsBase
    }
  )
}

/**
 * Authorizationヘッダーからユーザーを取得する
 * Nativeアプリからのリクエストで使用される
 */
export async function getUserFromAuthorizationHeader(
  authorizationHeader: string | null
): Promise<User | null> {
  if (!authorizationHeader) {
    console.log('[getUserFromAuthorizationHeader] No authorization header')
    return null
  }

  // "Bearer <token>" の形式を想定
  const token = authorizationHeader.replace(/^Bearer\s+/i, '')
  if (!token) {
    console.log('[getUserFromAuthorizationHeader] No token found in header')
    return null
  }

  try {
    // 通常のSupabaseクライアントを作成してトークンを検証
    const supabase = createSupabaseClient(
      NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY
    )

    // トークンからユーザー情報を取得
    const {
      data: { user },
      error
    } = await supabase.auth.getUser(token)

    if (error) {
      console.error(
        '[getUserFromAuthorizationHeader] Error getting user:',
        error.message
      )
      return null
    }

    if (!user) {
      console.log('[getUserFromAuthorizationHeader] User not found')
      return null
    }

    console.log('[getUserFromAuthorizationHeader] User found:', user.id)
    return user
  } catch (error) {
    console.error('[getUserFromAuthorizationHeader] Exception:', error)
    return null
  }
}
