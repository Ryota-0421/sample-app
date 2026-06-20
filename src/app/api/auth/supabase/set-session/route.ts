import { type NextRequest, NextResponse } from 'next/server'
import { createClient } from '~/lib/supabase/client'

/**
 * セキュリティ:
 * 任意のトークンで Cookie が上書きされるとセッションフィクセーションになるため、
 * React Native アプリ専用エンドポイントとして x-platform-type ヘッダ必須化。
 * ブラウザからの CSRF (悪意あるサイト→fetch) はヘッダ不一致で 403。
 */
export async function POST(req: NextRequest) {
  const platformType = req.headers.get('x-platform-type')
  if (platformType !== 'react-native') {
    return NextResponse.json(
      { error: 'このエンドポイントはネイティブアプリ専用です' },
      { status: 403 }
    )
  }

  const { access_token, refresh_token } = await req.json()

  if (!access_token || !refresh_token) {
    return NextResponse.json(
      { error: 'トークンが提供されていません' },
      { status: 400 }
    )
  }

  const supabase = await createClient(true)

  // サーバーサイドでセッションを設定
  await supabase.auth.setSession({
    access_token,
    refresh_token
  })

  return NextResponse.json(
    { message: 'セッションが設定されました' },
    { status: 200 }
  )
}
