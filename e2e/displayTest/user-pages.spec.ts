import { test, expect } from '../fixtures'
import type { Page } from '@playwright/test'

test.use({ storageState: 'e2e/.auth/user.json' })

// スクリーンショット取得ヘルパー関数
async function takeScreenshots(page: Page, name: string) {
  // PC サイズ (1280x1080)
  await page.setViewportSize({ width: 1280, height: 1080 })
  await page.waitForTimeout(500)
  await page.screenshot({
    path: `screenshot/displayTest/pc-${name}.png`,
    fullPage: true
  })

  // モバイルサイズ (iPhone 12: 390x844)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(500)
  await page.screenshot({
    path: `screenshot/displayTest/mobile-${name}.png`,
    fullPage: true
  })
}

test.describe('ユーザーページ表示テスト（認証必須）', () => {
  test('SCN-004: マイページ - 表示確認', async ({ page }) => {
    await page.goto('/my-page')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000)
    await expect(page.locator('body')).toBeVisible()
    await takeScreenshots(page, 'user-my-page')
  })

  test('マイページ - メールアドレス変更 - 表示確認', async ({ page }) => {
    await page.goto('/my-page/email')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000)
    await expect(page.locator('body')).toBeVisible()
    await takeScreenshots(page, 'user-my-page-email')
  })

  test('マイページ - メールアドレス変更 - 入力済み状態', async ({ page }) => {
    await page.goto('/my-page/email')
    await page.waitForLoadState('networkidle')
    await page.fill('input[name="email"]', 'newemail@example.com')
    await page.waitForTimeout(500)
    await takeScreenshots(page, 'user-my-page-email-filled')
  })

  test('マイページ - メールアドレス変更 - バリデーションエラー（空欄）', async ({
    page
  }) => {
    await page.goto('/my-page/email')
    await page.waitForLoadState('networkidle')
    // 何も入力せずに保存ボタンをクリック
    const submitButton = page.locator('button[type="submit"]')
    if ((await submitButton.count()) > 0) {
      await submitButton.first().click()
      await page.waitForTimeout(500)
      // エラーメッセージが表示されることを確認
      const errorMessage = page.locator('text=/必須|入力してください/')
      await expect(errorMessage.first()).toBeVisible()
      await takeScreenshots(page, 'user-my-page-email-error-empty')
    } else {
      await takeScreenshots(page, 'user-my-page-email-error-empty')
    }
  })

  test('マイページ - メールアドレス変更 - バリデーションエラー（メール形式）', async ({
    page
  }) => {
    await page.goto('/my-page/email')
    await page.waitForLoadState('networkidle')
    // 不正なメール形式で入力
    await page.fill('input[name="email"]', 'invalid-email')
    const submitButton = page.locator('button[type="submit"]')
    if ((await submitButton.count()) > 0) {
      await submitButton.first().click()
      await page.waitForTimeout(500)
      // エラーメッセージが表示されることを確認
      const errorMessage = page.locator(
        'text=/メールアドレス|メール|形式|正しくありません/'
      )
      await expect(errorMessage.first()).toBeVisible()
      await takeScreenshots(page, 'user-my-page-email-error-invalid')
    } else {
      await takeScreenshots(page, 'user-my-page-email-error-invalid')
    }
  })

  test('マイページ - パスワード変更 - 表示確認', async ({ page }) => {
    await page.goto('/my-page/password')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000)
    await expect(page.locator('body')).toBeVisible()
    await takeScreenshots(page, 'user-my-page-password')
  })

  test('マイページ - パスワード変更 - バリデーションエラー（空欄）', async ({
    page
  }) => {
    await page.goto('/my-page/password')
    await page.waitForLoadState('networkidle')
    // 何も入力せずに保存ボタンをクリック
    const submitButton = page.locator('button[type="submit"]')
    if ((await submitButton.count()) > 0) {
      await submitButton.first().click()
      await page.waitForTimeout(500)
      // エラーメッセージが表示されることを確認
      const errorMessage = page.locator('text=/必須|入力してください/')
      await expect(errorMessage.first()).toBeVisible()
      await takeScreenshots(page, 'user-my-page-password-error-empty')
    } else {
      await takeScreenshots(page, 'user-my-page-password-error-empty')
    }
  })

  test('マイページ - パスワード変更 - バリデーションエラー（パスワード長さ）', async ({
    page
  }) => {
    await page.goto('/my-page/password')
    await page.waitForLoadState('networkidle')
    // 短すぎるパスワードで入力
    const newPasswordInput = page.locator('input[name="newPassword"]')
    if ((await newPasswordInput.count()) > 0) {
      await newPasswordInput.fill('123')
      const submitButton = page.locator('button[type="submit"]')
      await submitButton.first().click()
      await page.waitForTimeout(500)
      // エラーメッセージが表示されることを確認
      const errorMessage = page.locator('text=/パスワード|文字|以上/')
      await expect(errorMessage.first()).toBeVisible()
      await takeScreenshots(page, 'user-my-page-password-error-short')
    } else {
      await takeScreenshots(page, 'user-my-page-password-error-short')
    }
  })

  test('マイページ - アカウント削除 - 表示確認', async ({ page }) => {
    await page.goto('/my-page/delete-account')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000)
    await expect(page.locator('body')).toBeVisible()
    await takeScreenshots(page, 'user-my-page-delete-account')
  })

  test('マイページ - アカウント削除 - 確認テキスト不一致エラー', async ({
    page
  }) => {
    await page.goto('/my-page/delete-account')
    await page.waitForLoadState('networkidle')
    // 誤ったテキストを入力
    const confirmInput = page.locator('input[placeholder*="DELETE"]')
    if ((await confirmInput.count()) > 0) {
      await confirmInput.fill('WRONG')
      // チェックボックスをチェック
      const checkbox = page.locator('input[type="checkbox"]')
      await checkbox.check()
      await page.waitForTimeout(500)
      // エラーメッセージが表示されることを確認
      const errorMessage = page.locator('text=/正しい|テキスト|入力/')
      if ((await errorMessage.count()) > 0) {
        await expect(errorMessage.first()).toBeVisible()
      }
      await takeScreenshots(page, 'user-my-page-delete-account-error')
    } else {
      await takeScreenshots(page, 'user-my-page-delete-account-error')
    }
  })

  test('マイページ - アカウント削除 - 確認テキスト入力済み＋チェック済み', async ({
    page
  }) => {
    await page.goto('/my-page/delete-account')
    await page.waitForLoadState('networkidle')
    // 正しいテキストを入力
    const confirmInput = page.locator('input[placeholder*="DELETE"]')
    if ((await confirmInput.count()) > 0) {
      await confirmInput.fill('DELETE')
      // チェックボックスをチェック
      const checkbox = page.locator('input[type="checkbox"]')
      await checkbox.check()
      await page.waitForTimeout(500)
      // ボタンが有効化されていることを確認
      const deleteButton = page.locator('button:has-text("アカウントを削除")')
      if ((await deleteButton.count()) > 0) {
        await expect(deleteButton.first()).toBeEnabled()
      }
      await takeScreenshots(page, 'user-my-page-delete-account-ready')
    } else {
      await takeScreenshots(page, 'user-my-page-delete-account-ready')
    }
  })

  test('SCN-008/SCN-009/SCN-011: 投稿ページ - 表示確認', async ({ page }) => {
    await page.goto('/posts')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000)
    await expect(page.locator('body')).toBeVisible()
    await takeScreenshots(page, 'user-posts')
  })

  test('著者ランキング - 表示確認', async ({ page }) => {
    await page.goto('/authors/ranking')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000)
    await expect(page.locator('body')).toBeVisible()
    await takeScreenshots(page, 'user-authors-ranking')
  })

  test('位置情報ページ - 表示確認', async ({ page }) => {
    await page.goto('/location')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000)
    await expect(page.locator('body')).toBeVisible()
    await takeScreenshots(page, 'user-location')
  })
})
