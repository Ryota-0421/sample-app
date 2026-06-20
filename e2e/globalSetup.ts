import {
  mkdirSync,
  rmSync,
  existsSync,
  copyFileSync,
  readFileSync,
  writeFileSync
} from 'node:fs'
import type { FullConfig } from '@playwright/test'
import path from 'node:path'

// .env ファイルから環境変数を手動で読み込む
// Next.js の環境変数は process.env に自動設定されないため
function loadEnvFile(envPath: string): Record<string, string> {
  if (!existsSync(envPath)) return {}
  const content = readFileSync(envPath, 'utf-8')
  const vars: Record<string, string> = {}
  for (const line of content.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const idx = trimmed.indexOf('=')
    if (idx < 0) continue
    const key = trimmed.slice(0, idx).trim()
    let val = trimmed.slice(idx + 1).trim()
    // クォートを除去
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1)
    }
    vars[key] = val
  }
  return vars
}

// プロジェクトルートの .env ファイルを読み込む
const envVars = loadEnvFile(path.join(__dirname, '../.env'))

// Supabase の設定（.env から読み込み、環境変数にフォールバック）
const SUPABASE_URL =
  envVars.NEXT_PUBLIC_SUPABASE_URL ??
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  'https://vlupraldocddbntlfgyj.supabase.co'
const SUPABASE_ANON_KEY =
  envVars.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ??
  ''

type SupabaseSession = {
  access_token: string
  refresh_token: string
  expires_in: number
  expires_at: number
  token_type: string
  user: {
    id: string
    email: string
    role: string
  }
}

// Supabase API を直接呼び出してセッションを取得する
// パスワード認証またはリフレッシュトークンを使用
async function getSupabaseSession(
  authFilePath: string,
  email: string,
  password: string
): Promise<SupabaseSession | undefined> {
  // まず既存のリフレッシュトークンを試みる
  if (existsSync(authFilePath)) {
    const existing = JSON.parse(readFileSync(authFilePath, 'utf-8'))
    const cookies = existing.cookies ?? []
    const authCookie = cookies.find((c: { name: string }) =>
      c.name?.includes('auth-token')
    )
    if (authCookie?.value?.startsWith('base64-')) {
      const decoded = Buffer.from(authCookie.value.slice(7), 'base64').toString(
        'utf-8'
      )
      const session = JSON.parse(decoded) as SupabaseSession
      const refreshToken = session.refresh_token

      if (refreshToken) {
        console.log(
          'globalSetup',
          `Refreshing session for ${email} using refresh_token`
        )
        const response = await fetch(
          `${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`,
          {
            method: 'POST',
            headers: {
              apikey: SUPABASE_ANON_KEY,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ refresh_token: refreshToken })
          }
        )
        if (response.ok) {
          const newSession = (await response.json()) as SupabaseSession
          if (newSession.access_token) {
            console.log(
              'globalSetup',
              `✅ Session refreshed for ${email} (expires: ${new Date(newSession.expires_at * 1000).toISOString()})`
            )
            return newSession
          }
        } else {
          const err = await response.json()
          console.log(
            'globalSetup',
            `Refresh token failed for ${email}:`,
            JSON.stringify(err)
          )
        }
      }
    }
  }

  // リフレッシュ失敗時はパスワード認証を試みる
  console.log('globalSetup', `Attempting password auth for ${email}`)
  const response = await fetch(
    `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
    {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, password })
    }
  )
  if (response.ok) {
    const session = (await response.json()) as SupabaseSession
    if (session.access_token) {
      console.log('globalSetup', `✅ Password auth successful for ${email}`)
      return session
    }
  }
  const err = await response.json()
  console.log(
    'globalSetup',
    `❌ Password auth failed for ${email}:`,
    JSON.stringify(err)
  )
  return undefined
}

// セッションを auth.json に書き込む（Playwright の storageState 形式）
function saveSessionToAuthFile(
  authFilePath: string,
  session: SupabaseSession,
  origin: string
) {
  const cookieName = `sb-${SUPABASE_URL.replace('https://', '').split('.')[0]}-auth-token`
  const cookieValue = `base64-${Buffer.from(JSON.stringify(session)).toString('base64')}`

  const storageState = {
    cookies: [
      {
        name: cookieName,
        value: cookieValue,
        domain: new URL(origin).hostname,
        path: '/',
        expires: session.expires_at + 365 * 24 * 60 * 60, // 1年後
        httpOnly: true,
        secure: true,
        sameSite: 'Strict'
      }
    ],
    origins: [
      {
        origin,
        localStorage: [{ name: 'DISABLE_LOCATORJS', value: '1' }]
      }
    ]
  }

  writeFileSync(authFilePath, JSON.stringify(storageState, null, 2))
  console.log(
    'globalSetup',
    `💾 Saved session to ${path.basename(authFilePath)}`
  )
}

async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0]?.use?.baseURL ?? 'https://localhost:3000'

  console.log('globalSetup', 'Starting setup with baseURL:', baseURL)

  // resultsディレクトリをクリーンアップ
  const resultsDir = path.join(__dirname, 'results')
  if (existsSync(resultsDir)) {
    rmSync(resultsDir, { recursive: true, force: true })
    console.log('globalSetup', 'Cleaned up results directory')
  }

  // .authディレクトリを作成
  mkdirSync(path.join(__dirname, '.auth'), { recursive: true })

  // SKIP_AUTH_SETUP=1 で認証セットアップをスキップ
  if (process.env.SKIP_AUTH_SETUP === '1') {
    console.log('globalSetup', 'Skipping auth setup (SKIP_AUTH_SETUP=1)')
    await prepareTestData()
    console.log('globalSetup', 'Setup completed (auth skipped)')
    return
  }

  const adminAuthPath = path.join(__dirname, '.auth/admin.json')
  const userAuthPath = path.join(__dirname, '.auth/user.json')

  // Supabase API を直接使ってセッションを更新する
  // ブラウザを起動せずに認証を処理するため、SSL 証明書の問題を回避できる
  const adminEmail = 'admin@if-tech.co.jp'
  const adminPassword = 'testJKuirhgol5tiuJNsiaufUFYUYuiskg'
  const userEmail = 'user@if-tech.co.jp'
  const userPassword = 'testJKuirhgol5tiuJNsiaufUFYUYuiskg'

  // admin セッションを更新
  const adminSession = await getSupabaseSession(
    adminAuthPath,
    adminEmail,
    adminPassword
  )
  if (adminSession) {
    saveSessionToAuthFile(adminAuthPath, adminSession, baseURL)
  } else {
    console.log(
      'globalSetup',
      '⚠️ Could not refresh admin session, using existing admin.json'
    )
  }

  // user セッションを更新
  const userSession = await getSupabaseSession(
    userAuthPath,
    userEmail,
    userPassword
  )
  if (userSession) {
    saveSessionToAuthFile(userAuthPath, userSession, baseURL)
  } else {
    console.log(
      'globalSetup',
      '⚠️ Could not refresh user session, using existing user.json'
    )
  }

  // admin.json から他プロジェクト用の auth ファイルをコピー
  // 各プロジェクトが独立したストレージを使うことでセッション競合を防ぐ
  if (existsSync(adminAuthPath)) {
    const adminFirefoxPath = path.join(__dirname, '.auth/admin-firefox.json')
    const adminSafariPath = path.join(__dirname, '.auth/admin-safari.json')
    const contentsPath = path.join(__dirname, '.auth/contents.json')
    const adminUnauthPath = path.join(__dirname, '.auth/admin-unauth.json')
    copyFileSync(adminAuthPath, adminFirefoxPath)
    copyFileSync(adminAuthPath, adminSafariPath)
    copyFileSync(adminAuthPath, contentsPath)
    copyFileSync(adminAuthPath, adminUnauthPath)
    console.log(
      'globalSetup',
      'Copied admin auth for all projects (Firefox, Safari, Contents, Unauthenticated)'
    )
  }

  // テストデータの準備
  await prepareTestData()

  console.log('globalSetup', 'Setup completed successfully')
}

async function prepareTestData() {
  console.log('globalSetup', 'Preparing test data')
  mkdirSync(path.join(__dirname, 'testData'), { recursive: true })
  console.log('globalSetup', 'Test data preparation completed')
}

export default globalSetup
