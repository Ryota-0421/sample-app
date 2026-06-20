import nextRoutes from 'nextjs-routes/config'
import { withSentryConfig } from '@sentry/nextjs'
const withRoutes = nextRoutes()

// Server Actionsで許可するオリジン（CloudFront、ALB経由の場合に必要）
const allowedOrigins = [
  '*.cloudfront.net',
  '*.ap-northeast-1.elb.amazonaws.com'
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  output: 'standalone',
  // Sentry の enabled 判定で client bundle から VERCEL_ENV を参照するために expose
  // (build optimizer が値を inline するため、build 時の値で評価される)
  env: {
    NEXT_PUBLIC_VERCEL_ENV: process.env.VERCEL_ENV
  },
  devIndicators: {
    buildActivity: false
    // buildActivityPosition: 'bottom-left'
  },
  turbopack: {
    rules: {
      '**/*.{tsx,jsx}': {
        loaders: [
          {
            loader: '@locator/webpack-loader',
            options: { env: 'development' }
          }
        ]
      }
    }
  },
  experimental: {
    optimizePackageImports: [
      '@mantine/core',
      '@mantine/hooks',
      '@tabler/icons-react'
    ],
    serverActions: {
      allowedOrigins
    }
  },
  compiler: {
    removeConsole:
      process.env.NODE_ENV === 'production'
        ? { exclude: ['error', 'warn'] }
        : false
  },
  async headers() {
    // 開発環境かどうかを判定
    const isDev = process.env.NODE_ENV === 'development'

    // 開発環境用のCSP設定（デバッグしやすいように緩和）
    const devCspValue = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://*.supabase.co https://*.supabase.in",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "img-src 'self' data: https: blob:",
      "font-src 'self' data: https://fonts.gstatic.com",
      "connect-src 'self' https://*.supabase.co https://*.supabase.in wss://*.supabase.co wss://*.supabase.in https://*.vercel.app https://*.ably.io wss://*.ably.io https://*.ably-realtime.com wss://*.ably-realtime.com https://*.realtime.ably.net wss://*.realtime.ably.net https://internet-up.ably-realtime.com https://*.sentry.io https://*.ingest.sentry.io",
      "media-src 'self'",
      "object-src 'none'",
      "frame-src 'self' https://vercel.live",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      'upgrade-insecure-requests'
    ].join('; ')

    // 本番環境用のCSP設定（より厳格）
    // セキュリティ: script-src から不要な *.supabase.co を削除（Supabaseはスクリプト配信しない）
    const prodCspValue = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://vercel.live",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "img-src 'self' data: https: blob:",
      "font-src 'self' data: https://fonts.gstatic.com",
      "connect-src 'self' https://*.supabase.co https://*.supabase.in wss://*.supabase.co wss://*.supabase.in https://*.vercel.app https://*.ably.io wss://*.ably.io https://*.ably-realtime.com wss://*.ably-realtime.com https://*.realtime.ably.net wss://*.realtime.ably.net https://internet-up.ably-realtime.com https://vercel.live wss://vercel.live https://*.sentry.io https://*.ingest.sentry.io",
      "media-src 'self'",
      "object-src 'none'",
      "frame-src 'self' https://vercel.live",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      'upgrade-insecure-requests'
    ].join('; ')

    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: isDev ? devCspValue : prodCspValue
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          // X-XSS-Protection は古い仕様で現代ブラウザでは無効のため削除
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload'
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin'
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()'
          }
        ]
      }
    ]
  }
}

export default withSentryConfig(withRoutes(nextConfig), {
  // build 時に source map upload に使う組織/プロジェクト/トークン
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,

  // CI 以外では Sentry CLI のログを抑制
  silent: !process.env.CI,

  // クライアント bundle に対して widen な source map upload を行う
  widenClientFileUpload: true,

  // SDK 内部の logger を本番 bundle から除去
  disableLogger: true,

  // Vercel Cron Monitors の自動有効化は今回スコープ外
  automaticVercelMonitors: false
})
