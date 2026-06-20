import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import {
  IS_ENABLE_BASIC_AUTH,
  BASIC_AUTH_USERNAME,
  BASIC_AUTH_PASSWORD,
  isLocal,
  isProd,
  EDGE_CONFIG
} from '../util/env'
import { MAINTENANCE_URL, MAINTENANCE_MODE_KEY } from './const/config'
import { get as getEdgeConfig } from '@vercel/edge-config'

type RedirectInfo =
  | {
      mode: 'redirect'
      url: string
    }
  | {
      mode: 'json'
      message: string
      init?: ResponseInit
    }

/**
 * Next.js middleware
 * Supabaseのセッションを更新する
 * */
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)'
  ]
}
export async function proxy(req: NextRequest) {
  !isProd && console.log('middleware', req.url)

  try {
    await checkMaintenanceModeByEdgeConfig(req)
    await authBasic(req)
    const res = NextResponse.next({
      request: {
        headers: req.headers
      }
    })
    return res
    // return await updateSession(req)
  } catch (e) {
    const info = e as RedirectInfo
    if (info.mode === 'redirect')
      return NextResponse.redirect(new URL(info.url, req.url))
    return NextResponse.json({ error: info.message }, info.init)
  }
}

async function checkMaintenanceModeByEdgeConfig(
  req: NextRequest
): Promise<void> {
  if (isLocal === true || EDGE_CONFIG === '') return
  if (req.nextUrl.pathname === MAINTENANCE_URL) return

  const isMaintenanceMode = await getEdgeConfig<boolean>(MAINTENANCE_MODE_KEY)

  if (isMaintenanceMode === true) {
    throw {
      mode: 'redirect',
      url: MAINTENANCE_URL
    }
  }
}

async function authBasic(req: NextRequest): Promise<void> {
  if (IS_ENABLE_BASIC_AUTH === false) return
  if (/^http.*\/api\/.*/.test(req.url) === true) return
  if (isLocal === true) return

  const basicAuth = req.headers.get('Authorization')

  if (basicAuth !== null) {
    const authValue = basicAuth.split(' ')[1]
    const [username, password] = atob(authValue).split(':')

    if (username === BASIC_AUTH_USERNAME && password === BASIC_AUTH_PASSWORD)
      return
  }

  // 認証エラー
  throw {
    message: 'Unauthorized',
    init: {
      status: 401,
      headers: {
        'WWW-Authenticate': 'Basic realm="Access to the site", charset="UTF-8"'
      }
    }
  }
}
