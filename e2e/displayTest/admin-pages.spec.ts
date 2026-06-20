import { test, expect } from '../fixtures'
import type { Page } from '@playwright/test'

test.use({ storageState: 'e2e/.auth/admin.json' })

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

test.describe('管理者ページ表示テスト（管理者のみ）', () => {
  test('SCN-014: 管理ダッシュボード - 表示確認', async ({ page }) => {
    await page.goto('/admin')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000) // ページロードを待機
    // ページが表示されることを確認
    await expect(page.locator('body')).toBeVisible()
    await takeScreenshots(page, 'admin-dashboard')
  })

  test('SCN-006/SCN-007: ユーザー管理 - 表示確認', async ({ page }) => {
    await page.goto('/admin/users')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000) // ページロードを待機
    // ページが表示されることを確認
    await expect(page.locator('body')).toBeVisible()
    await takeScreenshots(page, 'admin-users')
  })

  test('SCN-006/SCN-007: ユーザー管理 - 検索適用', async ({ page }) => {
    await page.goto('/admin/users')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000)
    // 検索ボックスを探す
    const searchInput = page.locator(
      'input[placeholder*="検索"], input[placeholder*="search"], input[type="search"], input[name="search"]'
    )
    if ((await searchInput.count()) > 0) {
      // 検索テキストを入力
      await searchInput.first().fill('user')
      await page.waitForTimeout(1000) // 検索結果を待機
      await takeScreenshots(page, 'admin-users-search')
    } else {
      // 検索ボックスが見つからない場合は通常表示をスクリーンショット
      await takeScreenshots(page, 'admin-users-search')
    }
  })

  test('投稿管理 - 表示確認', async ({ page }) => {
    await page.goto('/admin/posts')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000) // ページロードを待機
    // ページが表示されることを確認
    await expect(page.locator('body')).toBeVisible()
    await takeScreenshots(page, 'admin-posts')
  })

  test('投稿管理 - フィルター適用', async ({ page }) => {
    await page.goto('/admin/posts')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000)
    // フィルター要素を探す（セレクトボックス、チェックボックスなど）
    const filterSelect = page.locator('select, [role="combobox"]')
    if ((await filterSelect.count()) > 0) {
      // 最初のフィルターを選択
      const firstFilter = filterSelect.first()
      const options = firstFilter.locator('option')
      if ((await options.count()) > 1) {
        // 2番目のオプションを選択（1番目は通常「全て」）
        await firstFilter.selectOption({ index: 1 })
        await page.waitForTimeout(1000) // フィルター結果を待機
      }
      await takeScreenshots(page, 'admin-posts-filter')
    } else {
      // フィルターが見つからない場合は通常表示をスクリーンショット
      await takeScreenshots(page, 'admin-posts-filter')
    }
  })

  test('タグ管理 - 表示確認', async ({ page }) => {
    await page.goto('/admin/tags')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000) // ページロードを待機
    // ページが表示されることを確認
    await expect(page.locator('body')).toBeVisible()
    await takeScreenshots(page, 'admin-tags')
  })
})
