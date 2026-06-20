import type { CookieOptionsWithName } from '@supabase/ssr'
import { SESSION_COOKIE_MAX_AGE } from '~/src/const/config'
import { isLocal } from '~/util/env'

export const CookieOptionsBase: CookieOptionsWithName = {
  path: '/',
  // secure: true, // HTTPSでのみ送信
  secure: !isLocal, // HTTPSでのみ送信
  httpOnly: true, // JavaScriptでアクセス不可.trueにするとクライアントsupabaseが使えなくなる。
  sameSite: 'strict', // Cross-siteリクエストを禁止
  maxAge: SESSION_COOKIE_MAX_AGE // セッションクッキーの有効期限（7日間）
} as const
