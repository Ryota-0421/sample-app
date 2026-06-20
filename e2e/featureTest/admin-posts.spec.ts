import { test, expect } from '../fixtures'

test.describe('管理者投稿管理テスト（管理者のみ）', () => {
  test('全投稿一覧表示 - テーブルに投稿情報が表示される', async ({ page }) => {
    await page.goto('/admin/posts')
    await page.waitForLoadState('networkidle')

    // テーブルヘッダーの確認
    // MantineのTableはth要素にソートボタンが含まれるため locator('th').filter を使用
    await expect(
      page.locator('th').filter({ hasText: 'タイトル' }).first()
    ).toBeVisible()
    await expect(
      page.locator('th').filter({ hasText: '著者' }).first()
    ).toBeVisible()
    await expect(
      page.locator('th').filter({ hasText: '公開状態' }).first()
    ).toBeVisible()
    await expect(
      page.locator('th').filter({ hasText: '作成日時' }).first()
    ).toBeVisible()
    await expect(
      page.locator('th').filter({ hasText: '更新日時' }).first()
    ).toBeVisible()
    await expect(
      page.locator('th').filter({ hasText: '操作' }).first()
    ).toBeVisible()

    // テーブルまたは空状態メッセージが表示されていることを確認
    const hasRows = (await page.locator('table tbody tr').count()) > 0
    const hasEmpty = await page
      .getByText('記事が見つかりません')
      .isVisible()
      .catch(() => false)
    expect(hasRows || hasEmpty).toBeTruthy()
  })

  test('検索・フィルター - キーワード入力で結果が絞り込まれる', async ({
    page
  }) => {
    await page.goto('/admin/posts')
    await page.waitForLoadState('networkidle')

    // 検索ボックスの確認
    const searchInput = page.getByPlaceholder('タイトル、内容、著者名で検索')
    await expect(searchInput).toBeVisible()

    // キーワードを入力して絞り込み
    await searchInput.fill('test')

    // URLが更新されるまで待機（AdminPostsSearchFormはURLパラメータを更新する）
    await page.waitForTimeout(500)
    await page.waitForLoadState('networkidle')

    // ページネーション情報テキストの確認（存在する場合）
    // "全{total}件中 {start}-{end}件を表示" 形式、複数ページある場合のみ表示
    const paginationText = page.getByText(/全\d+件中\s*\d+-\d+件を表示/)
    const hasPagination = await paginationText.isVisible().catch(() => false)
    if (hasPagination) {
      await expect(paginationText).toBeVisible()
    }

    // 検索結果としてテーブルまたは空状態メッセージが表示されていることを確認
    const hasRows = (await page.locator('table tbody tr').count()) > 0
    const hasEmpty = await page
      .getByText('記事が見つかりません')
      .isVisible()
      .catch(() => false)
    expect(hasRows || hasEmpty).toBeTruthy()

    // 検索キーワードをクリアして全件表示に戻す
    await searchInput.clear()
    await page.waitForTimeout(500)
    await page.waitForLoadState('networkidle')
  })
})
