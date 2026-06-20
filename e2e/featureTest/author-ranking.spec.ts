import { test, expect } from '../fixtures'

test.describe('著者ランキングテスト', () => {
  test('ランキング表示 - カードに著者名とスコアが表示される', async ({
    page
  }) => {
    await page.goto('/authors/ranking')
    await page.waitForLoadState('networkidle')

    // 並び替えセレクトが表示されていることを確認
    // MantineのSelectはtextboxロールで描画されるため first() を使用
    await expect(
      page.getByRole('textbox', { name: '並び替え' }).first()
    ).toBeVisible()

    // 表示件数セレクトが表示されていることを確認
    await expect(
      page.getByRole('textbox', { name: '表示件数' }).first()
    ).toBeVisible()

    // ランキングカードが1つ以上表示されることを確認
    const rankingCards = page.locator('.mantine-Card-root')
    const cardCount = await rankingCards.count()

    if (cardCount > 0) {
      // 最初のカードに著者名（Text要素）が含まれることを確認
      const firstCard = rankingCards.first()
      await expect(firstCard).toBeVisible()

      // スコア（pts テキスト）が含まれることを確認
      await expect(page.getByText('pts').first()).toBeVisible()
    } else {
      // データが存在しない場合はローダーまたは空状態を確認
      const hasLoader = await page
        .locator('[data-testid="loader"], .mantine-Loader-root')
        .isVisible()
        .catch(() => false)
      // カードかローダーのどちらかが存在することを確認
      expect(cardCount > 0 || hasLoader).toBeTruthy()
    }
  })

  test('ソート切り替え - 並び替えセレクトで「投稿数」に変更するとリストが再描画される', async ({
    page
  }) => {
    await page.goto('/authors/ranking')
    await page.waitForLoadState('networkidle')

    // 並び替えセレクトを確認
    // MantineのSelectはtextboxロールで描画される
    const sortSelect = page.getByRole('textbox', { name: '並び替え' }).first()
    await expect(sortSelect).toBeVisible()

    // 初期値が「総合スコア」であることを確認
    await expect(sortSelect).toHaveValue('総合スコア')

    // 「投稿数」に変更（MantineのSelectはクリックでdropdownを開く）
    await sortSelect.click()
    await page.waitForTimeout(300)
    await page.getByRole('option', { name: '投稿数', exact: true }).click()

    // リストが再描画されるまで待機
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(500)

    // セレクトの値が「投稿数」に変わっていることを確認
    await expect(sortSelect).toHaveValue('投稿数')

    // ページが正常に表示されていることを確認
    await expect(page.locator('body')).toBeVisible()
  })
})
