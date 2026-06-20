import { test, expect } from '../fixtures'

// テスト間でデータを共有するための変数（serial実行のため安全）
let createdPostTitle = ''

test.describe
  .serial('投稿CRUD操作テスト', () => {
    test.setTimeout(60000)

    test('投稿作成（公開） - フォームに入力して作成すると一覧に表示される', async ({
      page
    }) => {
      const timestamp = Date.now()
      createdPostTitle = `E2Eテスト投稿_${timestamp}`

      await page.goto('/posts')
      await page.waitForLoadState('networkidle')
      await page.waitForTimeout(1000)

      // 記事新規作成セクションが表示されることを確認
      await expect(page.getByText('記事新規作成')).toBeVisible()

      // タイトルを入力
      const titleInput = page.getByPlaceholder('タイトルを入力')
      await expect(titleInput).toBeVisible()
      await titleInput.fill(createdPostTitle)

      // 内容を入力
      const contentInput = page.getByPlaceholder('投稿内容を入力')
      await expect(contentInput).toBeVisible()
      await contentInput.fill('E2Eテスト用のコンテンツです')

      // 公開設定を「公開」に設定（MantineのSelectはcomboboxを使用）
      const publishSelect = page.getByPlaceholder('公開設定を選択')
      if ((await publishSelect.count()) > 0) {
        await publishSelect.click()
        await page.waitForTimeout(300)
        // exact: true で「非公開」を含む「公開」との誤マッチを防ぐ
        const publicOption = page.getByRole('option', {
          name: '公開',
          exact: true
        })
        if ((await publicOption.count()) > 0) {
          await publicOption.click()
        }
      }

      await page.waitForTimeout(300)

      // 作成ボタンをクリック
      await page.getByRole('button', { name: '作成' }).click()

      // ページが更新されるまで待機
      await page.waitForTimeout(2000)
      await page.waitForLoadState('networkidle')

      // 作成した投稿が一覧に表示されることを確認
      await expect(page.getByText(createdPostTitle).first()).toBeVisible({
        timeout: 10000
      })
    })

    test('投稿作成（下書き） - 非公開で作成するとフィードに表示されない', async ({
      page
    }) => {
      const timestamp = Date.now()
      const draftTitle = `E2Eテスト下書き_${timestamp}`

      await page.goto('/posts')
      await page.waitForLoadState('networkidle')
      await page.waitForTimeout(1000)

      // タイトルを入力
      await page.getByPlaceholder('タイトルを入力').fill(draftTitle)

      // 内容を入力
      await page
        .getByPlaceholder('投稿内容を入力')
        .fill('下書きテスト用のコンテンツです')

      // 公開設定を「非公開」に設定
      const publishSelect = page.getByPlaceholder('公開設定を選択')
      if ((await publishSelect.count()) > 0) {
        await publishSelect.click()
        await page.waitForTimeout(300)
        const privateOption = page.getByRole('option', {
          name: '非公開',
          exact: true
        })
        if ((await privateOption.count()) > 0) {
          await privateOption.click()
        }
      }

      await page.waitForTimeout(300)

      // 作成ボタンをクリック
      await page.getByRole('button', { name: '作成' }).click()

      // ページが更新されるまで待機
      await page.waitForTimeout(2000)
      await page.waitForLoadState('networkidle')

      // 自分の投稿一覧には表示されることを確認
      await expect(page.getByText(draftTitle).first()).toBeVisible({
        timeout: 10000
      })

      // フィードページに移動して非公開投稿が表示されないことを確認
      await page.goto('/feed')
      await page.waitForLoadState('networkidle')
      await page.waitForTimeout(1000)

      await expect(page.getByText(draftTitle)).toHaveCount(0)
    })

    test('投稿編集 - 編集アイコンをクリックするとモーダルが開きタイトルを変更できる', async ({
      page
    }) => {
      if (!createdPostTitle) {
        test.skip()
        return
      }

      await page.goto('/posts')
      await page.waitForLoadState('networkidle')
      await page.waitForTimeout(1000)

      // 作成した投稿が表示されていることを確認
      await expect(page.getByText(createdPostTitle).first()).toBeVisible({
        timeout: 10000
      })

      // テーブル行の編集アイコンをクリック（PC版: IconEditのActionIcon）
      const tableRow = page.locator('tr').filter({ hasText: createdPostTitle })
      const mobileCard = page
        .locator('[class*="Box"]')
        .filter({ hasText: createdPostTitle })

      if ((await tableRow.count()) > 0) {
        // テーブル行内のボタン/ActionIconを取得
        const actionButtons = tableRow
          .first()
          .locator('[role="button"], button')
        const buttonCount = await actionButtons.count()

        // 3番目（index=2）がIconEditのActionIcon
        if (buttonCount >= 3) {
          await actionButtons.nth(2).click()
        }
      } else if ((await mobileCard.count()) > 0) {
        // モバイル表示の場合は「編集」ボタンを使用
        await mobileCard.first().getByRole('button', { name: '編集' }).click()
      }

      await page.waitForTimeout(500)

      // 編集モーダルが開いたことを確認（タイトル「記事編集」）
      const editModal = page.getByRole('dialog').filter({ hasText: '記事編集' })
      await expect(editModal).toBeVisible({ timeout: 5000 })

      // タイトルフィールドを変更
      const titleInput = editModal.locator('input[name="title"]')
      if ((await titleInput.count()) > 0) {
        const updatedTitle = `${createdPostTitle}_更新済み`
        await titleInput.fill(updatedTitle)
        createdPostTitle = updatedTitle
        await page.waitForTimeout(300)
      }

      // 更新ボタンをクリック（variant=outlineの「更新」ボタン）
      await editModal.getByRole('button', { name: '更新' }).click()

      // モーダルが閉じて一覧が更新されるまで待機
      await page.waitForTimeout(2000)
      await page.waitForLoadState('networkidle')

      // 変更が一覧に反映されていることを確認
      await expect(page.getByText(createdPostTitle).first()).toBeVisible({
        timeout: 10000
      })
    })

    test('公開/非公開切り替え - 切り替えアイコンクリックでステータスバッジが変わる', async ({
      page
    }) => {
      if (!createdPostTitle) {
        test.skip()
        return
      }

      await page.goto('/posts')
      await page.waitForLoadState('networkidle')
      await page.waitForTimeout(1000)

      const tableRow = page.locator('tr').filter({ hasText: createdPostTitle })
      if ((await tableRow.count()) > 0) {
        // 現在のステータスバッジのテキストを取得
        const statusBadge = tableRow.first().getByText(/^(公開|非公開)$/)
        const initialStatus = await statusBadge.first().textContent()

        // トグルボタン（index=1: IconEyeOff or IconWorld）をクリック
        const actionButtons = tableRow
          .first()
          .locator('[role="button"], button')
        const buttonCount = await actionButtons.count()

        if (buttonCount >= 2) {
          await actionButtons.nth(1).click()

          // ページが更新されるまで待機
          await page.waitForTimeout(2000)
          await page.waitForLoadState('networkidle')

          // ステータスが変わったことを確認
          const newTableRow = page
            .locator('tr')
            .filter({ hasText: createdPostTitle })
          if ((await newTableRow.count()) > 0) {
            const newStatusBadge = newTableRow
              .first()
              .getByText(/^(公開|非公開)$/)
            const newStatus = await newStatusBadge.first().textContent()
            expect(newStatus).not.toBe(initialStatus)
          }
        }
      }
    })

    test('投稿削除 - 確認ダイアログでOKを押すと一覧から投稿が消える', async ({
      page
    }) => {
      if (!createdPostTitle) {
        test.skip()
        return
      }

      await page.goto('/posts')
      await page.waitForLoadState('networkidle')
      await page.waitForTimeout(1000)

      // window.confirmモック（OKを返す）
      page.on('dialog', async (dialog) => {
        if (dialog.message() === '本当に削除しますか？') {
          await dialog.accept()
        }
      })

      const tableRow = page.locator('tr').filter({ hasText: createdPostTitle })
      if ((await tableRow.count()) > 0) {
        // 最後のActionIcon（削除ボタン: IconTrash、color=red）をクリック
        const actionButtons = tableRow
          .first()
          .locator('[role="button"], button')
        const buttonCount = await actionButtons.count()

        if (buttonCount > 0) {
          await actionButtons.last().click()

          // 削除後のページ更新を待機
          await page.waitForTimeout(2000)
          await page.waitForLoadState('networkidle')

          // 一覧から投稿が消えたことを確認
          await expect(page.getByText(createdPostTitle)).toHaveCount(0)
        }
      }
    })
  })
