import type { MyContext } from '~/lib/trpc/trpc'
import { appRouter } from '~/server/router'
import { fetchRequestHandler } from '@trpc/server/adapters/fetch'
import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import * as Sentry from '@sentry/nextjs'
import { CORS_ORIGIN_URL } from '~/util/env'
import { getUserFromAuthHeader } from '~/lib/auth'

/**
 * セキュリティ:
 * Allow-Credentials: true と組み合わせるため、
 * リクエストの Origin がホワイトリストに一致した場合のみ反映する。
 * 設定ミスで '*' が入っても CSRF にならないようサーバー側で防御。
 */
const ALLOWED_ORIGINS = CORS_ORIGIN_URL
  ? CORS_ORIGIN_URL.split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  : []

function setCorsHeaders(response: NextResponse, origin: string | null) {
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    response.headers.set('Access-Control-Allow-Origin', origin)
    response.headers.set('Vary', 'Origin')
    response.headers.set('Access-Control-Allow-Credentials', 'true')
  }
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  response.headers.set(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, x-platform-type'
  )
}

const handler = async (req: NextRequest) => {
  const origin = req.headers.get('origin')

  // OPTIONS メソッドへの対応（CORS プリフライト）
  if (req.method === 'OPTIONS') {
    const response = new NextResponse(null, { status: 204 })
    setCorsHeaders(response, origin)
    return response
  }

  // 通常のリクエスト処理
  const response = await fetchRequestHandler({
    endpoint: '/api/trpc',
    req,
    router: appRouter,
    createContext: async ({ req }): Promise<MyContext> => {
      // Nativeアプリからのリクエストの場合、Authorizationヘッダーを処理
      const authorizationHeader = req.headers.get('authorization')
      const platformType = req.headers.get('x-platform-type')

      // React Nativeアプリからのリクエストの場合
      if (platformType === 'react-native' && authorizationHeader) {
        const user = await getUserFromAuthHeader(authorizationHeader)
        if (user) {
          return {
            req,
            authUser: user,
            userId: user.id
          }
        }
      }

      // Webアプリからのリクエストまたは認証情報がない場合
      return { req }
    },
    onError: ({ error, type, path }) => {
      // 5xx 系のみ Sentry へ送信。4xx (BAD_REQUEST / UNAUTHORIZED / FORBIDDEN /
      // NOT_FOUND / CONFLICT / TOO_MANY_REQUESTS / TIMEOUT) は業務的に正常な
      // エラーフローなので送らない。
      if (error.code === 'INTERNAL_SERVER_ERROR') {
        Sentry.captureException(error.cause ?? error, {
          tags: {
            trpc_type: type,
            trpc_path: path ?? 'unknown'
          }
        })
      }
    }
  })

  // NextResponse に変換
  const nextResponse = new NextResponse(response.body, {
    status: response.status,
    headers: response.headers
  })

  // CORS ヘッダーを追加
  setCorsHeaders(nextResponse, origin)
  return nextResponse
}

export { handler as GET, handler as POST }
