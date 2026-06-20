import path from 'node:path'
import { TEST_ACCOUNTS as TEST_ACCOUNT_CREDENTIALS } from '../../const/testAccounts'

const ADMIN_AUTH_STATE = path.join(__dirname, '../.auth/admin.json')
const USER_AUTH_STATE = path.join(__dirname, '../.auth/user.json')

export const TEST_ACCOUNTS = {
  admin: {
    ...TEST_ACCOUNT_CREDENTIALS.admin,
    storageState: ADMIN_AUTH_STATE
  },
  user: {
    ...TEST_ACCOUNT_CREDENTIALS.user,
    storageState: USER_AUTH_STATE
  }
} as const

export type TestAccountType = keyof typeof TEST_ACCOUNTS
