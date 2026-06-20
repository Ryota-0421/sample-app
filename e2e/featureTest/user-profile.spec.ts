import { test, expect } from '../fixtures'

test.describe('ユーザープロフィール管理テスト', () => {
  test('マイページ表示 - プロフィール情報（名前・メール・登録日）が表示される', async ({
    page
  }) => {
    await page.goto('/my-page')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000)

    // ページが表示されることを確認
    await expect(page.locator('body')).toBeVisible()

    // ProfileEditFormの「プロフィールを編集」ボタンが表示されることを確認
    await expect(
      page.getByRole('button', { name: 'プロフィールを編集' })
    ).toBeVisible()

    // メールアドレスが表示されることを確認（@を含む文字列）
    // 複数箇所に同じメールアドレスが表示されるため first() を使用
    await expect(page.locator('text=/@/').first()).toBeVisible()

    // 登録日ラベルが表示されることを確認（AccountInfoコンポーネント）
    const registrationLabel = page.getByText('登録日')
    await expect(registrationLabel.first()).toBeVisible()
  })

  test('プロフィール編集 - 名前を変更して保存すると成功通知が表示される', async ({
    page
  }) => {
    test.setTimeout(60000)

    await page.goto('/my-page')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000)

    // ProfileEditFormの「プロフィールを編集」ボタンをクリック
    const editButton = page.getByRole('button', { name: 'プロフィールを編集' })
    await expect(editButton).toBeVisible()
    await editButton.click()
    await page.waitForTimeout(500)

    // nameフィールドに現在の値を取得
    const nameInput = page.locator('input[name="name"]')
    await expect(nameInput).toBeVisible()
    const originalName = await nameInput.inputValue()

    // 新しい名前を入力
    const newName = 'E2Eテストユーザー'
    await nameInput.fill(newName)
    await page.waitForTimeout(300)

    // 保存ボタンをクリック
    await page.getByRole('button', { name: '保存' }).click()

    // 成功通知が表示されることを確認（@mantine/notifications）
    // titleとdescriptionが別要素なので first() を使用
    await expect(
      page.getByText(/更新完了|プロフィールを更新しました/).first()
    ).toBeVisible({ timeout: 10000 })

    await page.waitForTimeout(1000)

    // 元の名前に戻す
    const editButtonAgain = page.getByRole('button', {
      name: 'プロフィールを編集'
    })
    await expect(editButtonAgain).toBeVisible({ timeout: 10000 })
    await editButtonAgain.click()
    await page.waitForTimeout(500)

    await page.locator('input[name="name"]').fill(originalName)
    await page.waitForTimeout(300)
    await page.getByRole('button', { name: '保存' }).click()
    await page.waitForTimeout(2000)
  })

  test('プロフィール編集バリデーション - nameを空にして保存するとエラーが表示される', async ({
    page
  }) => {
    await page.goto('/my-page')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000)

    // ProfileEditFormの「プロフィールを編集」ボタンをクリック
    const editButton = page.getByRole('button', { name: 'プロフィールを編集' })
    await expect(editButton).toBeVisible()
    await editButton.click()
    await page.waitForTimeout(500)

    // nameフィールドを空にする
    const nameInput = page.locator('input[name="name"]')
    await expect(nameInput).toBeVisible()
    // JavaScriptでinputをクリア（ブラウザのネイティブrequiredバリデーションを回避するためclearで値をセット）
    await nameInput.fill('')
    // ブラウザのrequired属性を回避するためevaluateでvalueを直接変更
    await page.evaluate(() => {
      const input = document.querySelector(
        'input[name="name"]'
      ) as HTMLInputElement
      if (input) {
        const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype,
          'value'
        )?.set
        nativeInputValueSetter?.call(input, '')
        input.dispatchEvent(new Event('input', { bubbles: true }))
        input.dispatchEvent(new Event('change', { bubbles: true }))
      }
    })
    await page.waitForTimeout(300)

    // 保存ボタンをクリック（type="submit"ボタン）
    await page.getByRole('button', { name: '保存' }).click()
    await page.waitForTimeout(1000)

    // バリデーションエラーが表示されることを確認
    // profileEditSchemaによると名前は「名前は必須です」
    const errorMessage = page.getByText(
      /名前は必須です|必須|入力してください|required/
    )
    const hasError = await errorMessage
      .first()
      .isVisible()
      .catch(() => false)

    // エラーが表示されるか、またはinputがHTML5バリデーションでinvalidになっていることを確認
    if (!hasError) {
      // HTML5 required バリデーションによってフォーム送信が防がれたことを確認
      const isInvalid = await page.evaluate(() => {
        const input = document.querySelector(
          'input[name="name"]'
        ) as HTMLInputElement
        return input ? !input.checkValidity() : false
      })
      // HTML5バリデーションか、カスタムエラーのどちらかが発生していることを確認
      expect(hasError || isInvalid).toBeTruthy()
    } else {
      await expect(errorMessage.first()).toBeVisible({ timeout: 5000 })
    }

    // キャンセルボタンで編集を終了
    const cancelButton = page.getByRole('button', { name: 'キャンセル' })
    if ((await cancelButton.count()) > 0) {
      await cancelButton.first().click()
    }
  })
})
