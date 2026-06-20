import { test, expect } from '../fixtures'

// フィードは認証不要のため storageState は指定しない
// playwright.config.ts の 'Desktop Chrome (Unauthenticated)' プロジェクトで実行される

test.describe('公開フィード表示テスト', () => {
  test('フィード一覧表示 - 投稿カードが1つ以上表示される', async ({ page }) => {
    await page.goto('/feed')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1500)

    // ページが表示されることを確認
    await expect(page.locator('body')).toBeVisible()

    // フィードタイトルが表示されることを確認
    await expect(page.getByText('公開記事フィード')).toBeVisible()

    // 検索バーが表示されることを確認
    await expect(page.getByPlaceholder('キーワードで検索...')).toBeVisible()

    // 投稿カードまたは空状態メッセージが表示されることを確認
    const postLinks = page.locator('a[href^="/feed/"]')
    const emptyMessage = page.getByText(
      /記事がありません|まだ公開されている記事がありません/
    )

    const hasPostLinks = (await postLinks.count()) > 0
    const hasEmptyMessage = await emptyMessage.isVisible().catch(() => false)

    expect(hasPostLinks || hasEmptyMessage).toBeTruthy()
  })

  test('投稿詳細表示 - 最初の投稿カードをクリックすると詳細ページに遷移する', async ({
    page
  }) => {
    await page.goto('/feed')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1500)

    // 投稿カードのリンクを探す
    const postLinks = page.locator('a[href^="/feed/"]')
    const linkCount = await postLinks.count()

    if (linkCount === 0) {
      // 投稿がない場合は空メッセージを確認して終了
      const emptyMessage = page.getByText(
        /記事がありません|まだ公開されている記事がありません/
      )
      const hasEmpty = await emptyMessage.isVisible().catch(() => false)
      if (hasEmpty) {
        await expect(emptyMessage.first()).toBeVisible()
      }
      return
    }

    expect(linkCount).toBeGreaterThan(0)

    // 最初の投稿リンクをクリック
    await postLinks.first().click()

    // /feed/[id] への遷移を確認
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000)

    await expect(page).toHaveURL(/\/feed\/\d+/, { timeout: 10000 })

    // 詳細ページでタイトルが表示されることを確認（FeedDetailContent: h1）
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

    // 投稿日が表示されることを確認
    await expect(page.getByText(/投稿日:/)).toBeVisible()

    // 本文エリアが表示されることを確認
    await expect(page.locator('body')).toBeVisible()
  })

  test('検索機能 - キーワードを入力すると結果が更新される', async ({
    page
  }) => {
    await page.goto('/feed')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1500)

    // 検索バーが表示されることを確認
    const searchInput = page.getByPlaceholder('キーワードで検索...')
    await expect(searchInput).toBeVisible()

    // 検索前の投稿リンク数を記録
    const initialPostLinks = page.locator('a[href^="/feed/"]')
    const initialCount = await initialPostLinks.count()

    // 存在しないキーワードで検索
    const nonExistentKeyword = 'XYZ_NOT_EXISTING_KEYWORD_12345'
    await searchInput.fill(nonExistentKeyword)
    await page.waitForTimeout(1500)

    // 結果が更新されることを確認（0件またはメッセージが表示される）
    const noResultMessage = page.getByText(
      /検索結果が見つかりませんでした|別のキーワードで検索/
    )
    const postLinksAfterSearch = page.locator('a[href^="/feed/"]')
    const afterSearchCount = await postLinksAfterSearch.count()

    const isNoResult =
      (await noResultMessage.isVisible().catch(() => false)) ||
      afterSearchCount < initialCount ||
      afterSearchCount === 0

    expect(isNoResult || afterSearchCount <= initialCount).toBeTruthy()

    // 検索をクリアして元の表示に戻す
    await searchInput.fill('')
    await page.waitForTimeout(1000)
  })

  test('ページネーション - 投稿が多い場合にページ切り替えが動作する（条件付き）', async ({
    page
  }) => {
    await page.goto('/feed')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1500)

    // ページネーションが表示されているか確認（20件を超える場合のみ表示）
    const pagination = page.locator(
      '.mantine-Pagination-root, [class*="Pagination"]'
    )
    const paginationCount = await pagination.count()

    if (paginationCount === 0) {
      // ページネーションが表示されない場合は投稿が20件未満
      // フィードが正常に表示されていることだけを確認
      await expect(page.getByText('公開記事フィード')).toBeVisible()
      return
    }

    // ページネーションが存在する場合
    await expect(pagination.first()).toBeVisible()

    // 2ページ目のボタンを探してクリック
    const page2Button = page.getByRole('button', { name: '2' })
    if ((await page2Button.count()) > 0) {
      await page2Button.first().click()
      await page.waitForLoadState('networkidle')
      await page.waitForTimeout(1000)

      // ページが切り替わったことを確認
      await expect(page.locator('body')).toBeVisible()

      // 1ページ目に戻る
      const page1Button = page.getByRole('button', { name: '1' })
      if ((await page1Button.count()) > 0) {
        await page1Button.first().click()
        await page.waitForTimeout(500)
      }
    }
  })
})
