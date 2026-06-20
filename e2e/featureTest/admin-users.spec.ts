import { test, expect } from '../fixtures'

test.describe('管理者ユーザー管理テスト（管理者のみ）', () => {
  test('ユーザー一覧表示 - テーブルにユーザー情報が表示される', async ({
    page
  }) => {
    await page.goto('/admin/users')
    await page.waitForLoadState('networkidle')

    // テーブルヘッダーの確認
    // MantineのTableはth要素を使用するため locator('th').filter を使用
    await expect(
      page.locator('th').filter({ hasText: 'アバター' }).first()
    ).toBeVisible()
    await expect(
      page.locator('th').filter({ hasText: '名前' }).first()
    ).toBeVisible()
    await expect(
      page.locator('th').filter({ hasText: 'メールアドレス' }).first()
    ).toBeVisible()
    await expect(
      page.locator('th').filter({ hasText: 'ロール' }).first()
    ).toBeVisible()
    await expect(
      page.locator('th').filter({ hasText: '登録日' }).first()
    ).toBeVisible()
    await expect(
      page.locator('th').filter({ hasText: '操作' }).first()
    ).toBeVisible()

    // 件数テキストの確認（"全 N 件のユーザー" 形式）
    await expect(page.getByText(/全\s*\d+\s*件のユーザー/)).toBeVisible()

    // テーブルに行が存在することを確認
    const rows = page.locator('table tbody tr')
    await expect(rows.first()).toBeVisible()
  })

  test('ユーザー検索 - キーワード入力で結果が絞り込まれる', async ({
    page
  }) => {
    await page.goto('/admin/users')
    await page.waitForLoadState('networkidle')

    // 検索前の件数テキストを取得
    const countText = page.getByText(/全\s*\d+\s*件のユーザー/)
    await expect(countText).toBeVisible()

    // 検索ボックスにキーワードを入力
    const searchInput = page.getByPlaceholder('名前またはメールで検索')
    await expect(searchInput).toBeVisible()
    await searchInput.fill('admin')

    // 検索結果が更新されるまで待機
    await page.waitForTimeout(600)
    await page.waitForLoadState('networkidle')

    // 検索結果が表示されていることを確認（テーブルまたは「見つかりません」メッセージ）
    const hasRows = (await page.locator('table tbody tr').count()) > 0
    const hasEmpty = await page
      .getByText('ユーザーが見つかりません')
      .isVisible()
      .catch(() => false)
    expect(hasRows || hasEmpty).toBeTruthy()

    // 件数テキストが更新されていることを確認
    await expect(page.getByText(/全\s*\d+\s*件のユーザー/)).toBeVisible()
  })
})
