import type { Instrumentation } from 'next'
import * as Sentry from '@sentry/nextjs'
import { getServerSentryConfig } from './lib/sentry/shared'

export const register = async () => {
  if (
    process.env.NEXT_RUNTIME === 'nodejs' ||
    process.env.NEXT_RUNTIME === 'edge'
  ) {
    Sentry.init(getServerSentryConfig())
  }
}

export const onRequestError: Instrumentation.onRequestError =
  Sentry.captureRequestError
