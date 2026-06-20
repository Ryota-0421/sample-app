// 設定値を定義する
import type { LinkProps } from 'next/link'

// アプリ名（タイトル、ヘッダーなどで使用）
export const PROJECT_NAME = 'My App'

// Cookieの有効期限
export const SESSION_COOKIE_MAX_AGE = 60 * 60 * 24 * 7 * 1000

// 認証後のリダイレクト先
export const AFTER_SIGNIN_PATH = '/feed' satisfies LinkProps['href']
export const AFTER_SIGNOUT_PATH = '/signin' satisfies LinkProps['href']

export const AFTER_SIGNUP_PATH = '/feed' satisfies LinkProps['href']

// メンテナンスページ
export const MAINTENANCE_MODE_KEY = 'isMaintenanceMode'
export const MAINTENANCE_URL = '/maintenance' satisfies LinkProps['href']

// ログイン済みチェックで失敗した際のリダイレクト先
export const NOT_AUTH_REDIRECT_URL: string =
  '/signin' satisfies LinkProps['href']
