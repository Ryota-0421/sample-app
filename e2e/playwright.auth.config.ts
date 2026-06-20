import { defineConfig, devices } from '@playwright/test'
import path from 'node:path'

const PORT = process.env.PORT || 3000
const baseURL = `https://localhost:${PORT}`

/**
 * 認証フローテスト専用の設定
 * - globalSetup をスキップ（新規登録から始まるため）
 * - HTTP で接続
 */
export default defineConfig({
  testDir: path.join(__dirname),
  outputDir: 'results/',
  timeout: 120 * 1000,
  retries: 0,
  workers: 1,

  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure'
  },

  projects: [
    {
      name: 'Desktop Chrome (Unauthenticated)',
      use: {
        ...devices['Desktop Chrome']
      }
    }
  ]
})
