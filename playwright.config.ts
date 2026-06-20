import { defineConfig, devices } from '@playwright/test'
import path from 'node:path'

const PORT = process.env.PORT || 3000
const baseURL = `https://localhost:${PORT}`

export default defineConfig({
  testDir: path.join(__dirname, 'e2e'),
  outputDir: 'e2e/results/',
  timeout: 30 * 1000,
  retries: 0,
  // featureTest は認証セッションのリフレッシュ競合を防ぐため workers: 1 が安定
  // displayTest 等の並列実行が必要な場合は `bunx playwright test --workers=5` で上書き可能
  workers: 1,
  globalSetup: './e2e/globalSetup.ts',

  // webServer: {
  //   command: 'bun run dev',
  //   url: baseURL,
  //   timeout: 120 * 1000,
  //   reuseExistingServer: !process.env.CI
  // },

  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    ignoreHTTPSErrors: true // ローカル開発環境の自己署名証明書を許可
  },

  projects: [
    // featureTest: 認証が必要な機能テスト。セッション競合を防ぐため1プロジェクトのみで実行
    // 各 serial テストが独立した refresh_token を使う必要があるため単一プロジェクトに集約
    {
      name: 'Desktop Chrome (Admin)',
      testMatch: ['**/featureTest/**'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'e2e/.auth/admin.json'
      }
    },

    // displayTest/authTest/acceptanceTest: 複数ブラウザでの表示確認
    // 認証セッションのリフレッシュ競合を避けるため独立したストレージファイルを使用
    {
      name: 'Desktop Chrome (Unauthenticated)',
      testMatch: [
        '**/displayTest/**',
        '**/authTest/**',
        '**/acceptanceTest/**'
      ],
      use: {
        ...devices['Desktop Chrome'],
        // admin-unauth.json は globalSetup で admin.json からコピーされる
        storageState: 'e2e/.auth/admin-unauth.json'
      }
    },
    {
      name: 'Desktop Chrome (Contents)',
      testMatch: [
        '**/displayTest/**',
        '**/authTest/**',
        '**/acceptanceTest/**'
      ],
      use: {
        ...devices['Desktop Chrome'],
        // contents.json は globalSetup で admin.json からコピーされる
        storageState: 'e2e/.auth/contents.json'
      }
    },
    {
      name: 'Desktop Firefox',
      testMatch: [
        '**/displayTest/**',
        '**/authTest/**',
        '**/acceptanceTest/**'
      ],
      use: {
        ...devices['Desktop Firefox'],
        // admin-firefox.json は globalSetup で admin.json からコピーされる
        storageState: 'e2e/.auth/admin-firefox.json'
      }
    },
    {
      name: 'Desktop Safari',
      testMatch: [
        '**/displayTest/**',
        '**/authTest/**',
        '**/acceptanceTest/**'
      ],
      use: {
        ...devices['Desktop Safari'],
        // admin-safari.json は globalSetup で admin.json からコピーされる
        storageState: 'e2e/.auth/admin-safari.json'
      }
    }
    // スマホ想定でもあるなら、コメント解除する
    // {
    //   name: "Mobile Chrome",
    //   use: {
    //     ...devices["Pixel 5"],
    //   },
    // },
    // {
    //   name: "Mobile Safari",
    //   use: devices["iPhone 12"],
    // }
  ]
})
