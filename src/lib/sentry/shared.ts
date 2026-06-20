import type { ErrorEvent, EventHint } from '@sentry/nextjs'

// Web 用 Sentry 設定の共通モジュール。
// server / edge / client の 3 ランタイムで重複していた設定を一箇所に集約する。
//
// 環境判定は Vercel の VERCEL_ENV を正としたい。
// - server / edge: process.env.VERCEL_ENV をそのまま参照可能
// - client: build 時に inline される NEXT_PUBLIC_VERCEL_ENV を参照
//   （next.config.mjs の env セクションで expose 済み）
//
// util/env.ts の isProd / isPreview は VERCEL_ENV を直接参照しており
// client bundle では undefined になるため、ここでは shared 内で再判定する。

type SentryRuntime = 'server' | 'client'

const getVercelEnv = (runtime: SentryRuntime): string | undefined => {
  if (runtime === 'client') {
    return process.env.NEXT_PUBLIC_VERCEL_ENV
  }
  return process.env.VERCEL_ENV
}

const isVercelProdOrPreview = (vercelEnv: string | undefined): boolean =>
  vercelEnv === 'production' || vercelEnv === 'preview'

/**
 * Authorization / Cookie ヘッダーを送信前に削除する beforeSend ヘルパー。
 * tRPC や Supabase が付与する機密ヘッダーが Sentry に流れるのを防ぐ。
 */
export const scrubSensitiveHeaders = (
  event: ErrorEvent,
  _hint: EventHint
): ErrorEvent => {
  if (event.request?.headers) {
    const headers = event.request.headers
    delete headers.authorization
    delete headers.Authorization
    delete headers.cookie
    delete headers.Cookie
  }
  return event
}

type ServerSentryConfig = {
  dsn: string | undefined
  enabled: boolean
  environment: string
  release: string | undefined
  tracesSampleRate: number
  sendDefaultPii: false
  debug: false
  beforeSend: typeof scrubSensitiveHeaders
}

/**
 * server / edge runtime 用の Sentry init オプションを生成する。
 * VERCEL_ENV が production / preview のときだけ enabled。
 */
export const getServerSentryConfig = (): ServerSentryConfig => {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN
  const vercelEnv = getVercelEnv('server')
  const enabled = !!dsn && isVercelProdOrPreview(vercelEnv)

  return {
    dsn,
    enabled,
    environment: vercelEnv ?? process.env.NODE_ENV ?? 'development',
    release: process.env.VERCEL_GIT_COMMIT_SHA,
    tracesSampleRate: vercelEnv === 'production' ? 0.1 : 0.3,
    sendDefaultPii: false,
    // SDK 内部ログを本番で抑止
    debug: false,
    beforeSend: scrubSensitiveHeaders
  }
}

type ClientSentryConfig = ServerSentryConfig & {
  replaysSessionSampleRate: 0
  replaysOnErrorSampleRate: 0
}

/**
 * client runtime 用の Sentry init オプションを生成する。
 * Replay は本プロジェクトのスコープ外のため明示的に無効化するが、
 * `integrations` フィールドは設定しない（指定すると SDK のデフォルト
 * integrations、例えば globalHandlers / breadcrumbs / dedupe などが
 * 全て上書きされてしまう）。
 */
export const getClientSentryConfig = (): ClientSentryConfig => {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN
  const vercelEnv = getVercelEnv('client')
  const enabled = !!dsn && isVercelProdOrPreview(vercelEnv)

  return {
    dsn,
    enabled,
    environment: vercelEnv ?? process.env.NODE_ENV ?? 'development',
    release: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA,
    tracesSampleRate: vercelEnv === 'production' ? 0.1 : 0.3,
    sendDefaultPii: false,
    debug: false,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
    beforeSend: scrubSensitiveHeaders
  }
}
