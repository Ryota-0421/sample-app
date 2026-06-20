import { test, expect } from '../fixtures'

// storageState はプロジェクト設定（playwright.config.ts）に委ねる
// Desktop Chrome (Admin): e2e/.auth/admin.json
// Desktop Firefox: e2e/.auth/admin-firefox.json  (admin.jsonのコピー)
// Desktop Safari: e2e/.auth/admin-safari.json   (admin.jsonのコピー)
// 各プロジェクトが独立したストレージを使うことでセッション競合を防ぐ

// CRUDテストは順番実行が必要なため serial で実行
test.describe
  .serial('管理者タグCRUDテスト（管理者のみ）', () => {
    // プロジェクト名とタイムスタンプを組み合わせて一意性を確保
    // serial内で共有する変数（最初のテストで初期化）
    let tagName = ''
    let tagSlug = ''
    let updatedTagName = ''

    test.setTimeout(60000)

    test('タグ一覧表示 - テーブルにタグ情報が表示される', async ({
      page
    }, testInfo) => {
      // プロジェクト名とタイムスタンプでユニークなタグ名を生成
      // slugは30文字以内 (^[a-z0-9-]+$) の制約があるため短縮する
      // e2e-tag- (8) + pid (3) + - (1) + ts8 (8) = 20文字
      // プロジェクト名の末尾部分（ユニークな部分）を使用して衝突を避ける
      // 例: "Desktop Chrome (Admin)" → "Admin" → "adm"
      //     "Desktop Firefox" → "Firefox" → "fir"
      const rawName = testInfo.project.name
      const lastWord =
        rawName.replace(/[()]/g, '').trim().split(/\s+/).pop() ?? rawName
      const projectId = lastWord
        .replace(/[^a-zA-Z0-9]/g, '')
        .toLowerCase()
        .slice(0, 3)
      const ts = String(Date.now()).slice(-8)
      tagName = `E2Eタグ_${projectId}_${ts}`
      tagSlug = `e2e-tag-${projectId}-${ts}`
      updatedTagName = `E2Eタグ更新_${projectId}_${ts}`

      await page.goto('/admin/tags')
      await page.waitForLoadState('networkidle')

      // テーブルヘッダーの確認
      // MantineのTableはth要素を使用するため locator('th').filter を使用
      await expect(
        page.locator('th').filter({ hasText: '色' }).first()
      ).toBeVisible()
      await expect(
        page.locator('th').filter({ hasText: 'タグ名' }).first()
      ).toBeVisible()
      await expect(
        page.locator('th').filter({ hasText: 'スラッグ' }).first()
      ).toBeVisible()
      await expect(
        page.locator('th').filter({ hasText: '投稿数' }).first()
      ).toBeVisible()
      await expect(
        page.locator('th').filter({ hasText: '操作' }).first()
      ).toBeVisible()

      // 「新規タグ作成」ボタンが表示されていることを確認
      await expect(
        page.getByRole('button', { name: '新規タグ作成' })
      ).toBeVisible()
    })

    test('タグ作成 - 新規タグをフォームから作成できる', async ({ page }) => {
      await page.goto('/admin/tags')
      await page.waitForLoadState('networkidle')

      // 「新規タグ作成」ボタンをクリック
      await page.getByRole('button', { name: '新規タグ作成' }).click()

      // モーダルが開くことを確認
      await expect(page.getByRole('dialog')).toBeVisible()
      await expect(
        page.getByRole('heading', { name: '新規タグ作成' })
      ).toBeVisible()

      // タグ名を入力
      const nameInput = page.getByLabel('タグ名')
      await expect(nameInput).toBeVisible()
      await nameInput.fill(tagName)

      // スラッグを入力
      const slugInput = page.getByLabel('スラッグ')
      await expect(slugInput).toBeVisible()
      await slugInput.fill(tagSlug)

      // 「作成」ボタンをクリック（モーダル内に限定）
      await page
        .getByRole('dialog')
        .getByRole('button', { name: '作成' })
        .click()

      // モーダルが閉じることを確認
      await expect(page.getByRole('dialog')).not.toBeVisible({ timeout: 10000 })

      // 作成したタグが一覧に表示されることを確認
      await page.waitForLoadState('networkidle')
      // タグ名はBadgeのspanに表示されるため、行ベースで確認
      await expect(page.locator('tr').filter({ hasText: tagName })).toBeVisible(
        { timeout: 10000 }
      )
    })

    test('タグ編集 - 作成したタグの名前を変更できる', async ({ page }) => {
      await page.goto('/admin/tags')
      await page.waitForLoadState('networkidle')

      // 作成したタグの行を特定する
      const tagRow = page.locator('tr').filter({ hasText: tagName })
      await expect(tagRow).toBeVisible()

      // 編集ボタン（ActionIcon with IconEdit）をクリック
      // 投稿数が0であれば削除ボタンより先に編集ボタンが存在する
      const editButton = tagRow.locator('button').first()
      await editButton.click()

      // モーダルが開くことを確認
      await expect(page.getByRole('dialog')).toBeVisible()
      await expect(
        page.getByRole('heading', { name: 'タグ編集' })
      ).toBeVisible()

      // タグ名を変更
      const nameInput = page.getByLabel('タグ名')
      await nameInput.clear()
      await nameInput.fill(updatedTagName)

      // 「更新」ボタンをクリック
      await page.getByRole('button', { name: '更新' }).click()

      // モーダルが閉じることを確認
      await expect(page.getByRole('dialog')).not.toBeVisible({ timeout: 10000 })

      // 変更後のタグ名が一覧に表示されることを確認
      await page.waitForLoadState('networkidle')
      await expect(
        page.locator('tr').filter({ hasText: updatedTagName })
      ).toBeVisible({ timeout: 10000 })
    })

    test('タグ削除 - 作成したタグを確認ダイアログ経由で削除できる', async ({
      page
    }) => {
      await page.goto('/admin/tags')
      await page.waitForLoadState('networkidle')

      // 更新後のタグの行を特定する
      const tagRow = page.locator('tr').filter({ hasText: updatedTagName })
      await expect(tagRow).toBeVisible()

      // confirm ダイアログを自動承認する
      page.on('dialog', async (dialog) => {
        expect(dialog.message()).toContain(
          'このタグを削除してもよろしいですか？'
        )
        await dialog.accept()
      })

      // 削除ボタン（ActionIcon with IconTrash）をクリック
      // 削除ボタンは2番目のボタン（赤色）
      const deleteButton = tagRow.locator('button').nth(1)
      await deleteButton.click()

      // 削除後にタグが一覧から消えることを確認
      await page.waitForLoadState('networkidle')
      await expect(
        page.locator('tr').filter({ hasText: updatedTagName })
      ).toHaveCount(0, { timeout: 10000 })
    })
  })
