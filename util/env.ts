// 環境
export const isProd = process.env.VERCEL_ENV === 'production'
export const isPreview = process.env.VERCEL_ENV === 'preview'
export const isDevelopment = process.env.VERCEL_ENV === 'development'
export const isLocal = !!process.env.IS_LOCAL

export const isTest = process.env.NODE_ENV === 'test'
export const env = isProd
  ? 'production'
  : isPreview
    ? 'preview'
    : isDevelopment
      ? 'development'
      : isTest
        ? 'test'
        : 'local'
export const isBuild = process.env.NEXT_BUILD === 'true'

export const isMobile = typeof window !== 'undefined' && window.innerWidth < 600

export const isServer = typeof window === 'undefined'

// Basic Auth
export const IS_ENABLE_BASIC_AUTH = process.env.IS_ENABLE_BASIC_AUTH === 'true'
export const BASIC_AUTH_USERNAME = process.env.BASIC_AUTH_USERNAME ?? ''
export const BASIC_AUTH_PASSWORD = process.env.BASIC_AUTH_PASSWORD ?? ''

// Supabase
export const NEXT_PUBLIC_SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
export const NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ?? ''
export const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY ?? ''

// Cognito
export const NEXT_PUBLIC_COGNITO_USER_POOL_ID =
  process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID ?? ''
export const NEXT_PUBLIC_COGNITO_CLIENT_ID =
  process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID ?? ''
export const NEXT_PUBLIC_COGNITO_REGION =
  process.env.NEXT_PUBLIC_COGNITO_REGION ?? 'ap-northeast-1'

// CORS
export const CORS_ORIGIN_URL = process.env.CORS_ORIGIN_URL ?? ''

// Vercel EdgeConfg
export const EDGE_CONFIG = process.env.EDGE_CONFIG ?? ''

// Resend
export const RESEND_API_KEY = process.env.RESEND_API_KEY ?? ''
export const RESEND_FROM_EMAIL =
  process.env.RESEND_FROM_EMAIL ?? 'onboarding@resend.dev'

// Site URL (Vercel)
// Vercelでは VERCEL_URL が自動的に設定される（例: your-app.vercel.app）
// 本番環境では NEXT_PUBLIC_SITE_URL を明示的に設定することを推奨
export const NEXT_PUBLIC_SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : 'http://localhost:3000')
