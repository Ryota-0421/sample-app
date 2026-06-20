import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { createClient } from '~/lib/supabase/client'
import { AFTER_SIGNIN_PATH } from '@/const/config'
import { NEXT_PUBLIC_SITE_URL } from '~/util/env'
/**
 * EmailConfirmをONにする場合、このAPIへリダイレクトをかける
 * supabaseの認証コードを取得してセッションを取得する
 */
export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')

  if (code) {
    const supabase = await createClient(true)
    await supabase.auth.exchangeCodeForSession(code)
  }

  // URL to redirect to after sign in process completes
  return NextResponse.redirect(`${NEXT_PUBLIC_SITE_URL}${AFTER_SIGNIN_PATH}`)
}
