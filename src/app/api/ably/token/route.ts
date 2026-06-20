import { NextResponse } from 'next/server'
import Ably from 'ably'

const ABLY_DEMO_KEY =
  'O04mng.58JZaQ:th8doVceCAygRTSe1xuDrx7Ei5ox3zGExKy9b9agSSU'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const clientId = searchParams.get('clientId') || 'anonymous'

    // サーバー側でAblyクライアントを作成
    const apiKey = process.env.ABLY_API_KEY

    if (!apiKey) {
      console.warn('ABLY_API_KEY not set, using demo key')
      // デモ用のAPIキーを使用
      const ably = new Ably.Rest(ABLY_DEMO_KEY)

      const tokenRequest = await ably.auth.createTokenRequest({
        clientId,
        capability: {
          '*': ['publish', 'subscribe', 'presence']
        },
        timestamp: Date.now()
      })

      return NextResponse.json({ tokenRequest })
    }

    const ably = new Ably.Rest(apiKey)

    // トークンリクエストを生成
    const tokenRequest = await ably.auth.createTokenRequest({
      clientId,
      capability: {
        '*': ['publish', 'subscribe', 'presence']
      },
      timestamp: Date.now()
    })

    return NextResponse.json({ tokenRequest })
  } catch (error) {
    console.error('Token generation error:', error)
    return NextResponse.json(
      {
        error: 'Failed to generate token',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
