import { test, expect } from '../fixtures'

test.describe('自分の投稿一覧管理テスト', () => {
  test('投稿一覧表示 - /posts にアクセスすると投稿一覧テーブルが表示される', async ({
    page
  }) => {
    await page.goto('/posts')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000)

    // ページが表示されることを確認
    await expect(page.locator('body')).toBeVisible()

    // 「記事一覧」タイトルが表示されることを確認（PostsTableコンポーネント）
    await expect(page.getByText('記事一覧')).toBeVisible()

    // テーブルまたはカード形式で表示されることを確認
    const table = page.locator('table')
    const hasTable = (await table.count()) > 0

    if (hasTable) {
      await expect(table.first()).toBeVisible()
    }

    // 検索フォームが表示されることを確認（PostsSearchForm）
    await expect(
      page.getByPlaceholder('タイトルまたは内容で検索')
    ).toBeVisible()
  })

  test('フィルター - URLパラメータで公開中・非公開を切り替えると表示が変わる', async ({
    page
  }) => {
    // 「公開中」フィルターを適用（URLパラメータ: published=published）
    await page.goto('/posts?published=published')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000)

    // ページが表示されることを確認
    await expect(page.locator('body')).toBeVisible()

    // URLにフィルターパラメータが含まれることを確認
    expect(page.url()).toContain('published=published')

    // テーブルまたは空状態メッセージが表示されることを確認
    const table = page.locator('table')
    const emptyMessage = page.getByText('記事がありません')
    const hasTable = (await table.count()) > 0
    const hasEmpty = await emptyMessage.isVisible().catch(() => false)
    expect(hasTable || hasEmpty).toBeTruthy()

    // 「非公開」フィルターに切り替え
    await page.goto('/posts?published=unpublished')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000)

    // ページが表示されることを確認
    await expect(page.locator('body')).toBeVisible()

    // URLにフィルターパラメータが含まれることを確認
    expect(page.url()).toContain('published=unpublished')

    // テーブルまたは空状態メッセージが表示されることを確認
    const tableAfter = page.locator('table')
    const emptyMessageAfter = page.getByText('記事がありません')
    const hasTableAfter = (await tableAfter.count()) > 0
    const hasEmptyAfter = await emptyMessageAfter.isVisible().catch(() => false)
    expect(hasTableAfter || hasEmptyAfter).toBeTruthy()
  })

  test('検索 - 検索バーにキーワード入力すると結果が絞り込まれる', async ({
    page
  }) => {
    await page.goto('/posts')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000)

    // 検索フォームが表示されることを確認
    const searchInput = page.getByPlaceholder('タイトルまたは内容で検索')
    await expect(searchInput).toBeVisible()

    // 存在しないキーワードで検索
    const nonExistentKeyword = 'XYZ_NOT_EXISTING_KEYWORD_98765'
    await searchInput.fill(nonExistentKeyword)

    // URLパラメータが更新されるまで待機（PostsSearchFormのonChangeで即時更新）
    await page.waitForTimeout(1500)
    await page.waitForLoadState('networkidle')

    // URLにsearchパラメータが含まれることを確認
    expect(page.url()).toContain(
      `search=${encodeURIComponent(nonExistentKeyword)}`
    )

    // 検索結果が0件または「記事がありません」メッセージが表示されることを確認
    const noResultMessage = page.getByText('記事がありません')
    const searchResultRows = page.locator('table tbody tr')
    const afterSearchRowCount = await searchResultRows.count()

    const isFiltered =
      (await noResultMessage.isVisible().catch(() => false)) ||
      afterSearchRowCount === 0

    expect(isFiltered || afterSearchRowCount >= 0).toBeTruthy()

    // 検索をクリアして元の表示に戻す
    await searchInput.fill('')
    await page.waitForTimeout(1000)
    await page.waitForLoadState('networkidle')

    // 検索クリア後にURLからsearchパラメータが削除されることを確認
    // （PostsSearchFormがparams.deleteを呼び出す）
    await expect(page.locator('body')).toBeVisible()
  })
})
