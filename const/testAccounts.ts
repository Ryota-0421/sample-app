export const TEST_ACCOUNTS = {
  admin: {
    email: 'admin@if-tech.co.jp',
    password: 'testJKuirhgol5tiuJNsiaufUFYUYuiskg'
  },
  user: {
    email: 'user@if-tech.co.jp',
    password: 'testJKuirhgol5tiuJNsiaufUFYUYuiskg'
  }
} as const

export type TestAccountType = keyof typeof TEST_ACCOUNTS
