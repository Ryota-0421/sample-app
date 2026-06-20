import * as Sentry from '@sentry/nextjs'
import { getClientSentryConfig } from './lib/sentry/shared'

// Sentry の client init は共通モジュールに集約。
// integrations は指定しない（SDK のデフォルト integrations が
// 全て上書きされてしまうため。Replay 無効化は replays*SampleRate: 0 で十分）。
Sentry.init(getClientSentryConfig())

// Next.js App Router の navigation tracing 用
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart
