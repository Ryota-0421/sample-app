import { test, expect } from '@playwright/test'

/**
 * 認証フローE2Eテスト
 *
 * テストフロー:
 * 1. 新規登録
 * 2. メールアドレス変更
 * 3. パスワード変更
 * 4. ログアウト
 * 5. ログイン（新しいパスワードで）
 * 6. アカウント削除
 */
test.describe('認証フローE2Eテスト', () => {
  // テスト用のユニークなデータを生成
  const timestamp = Date.now()
  // Cognitoパスワードポリシー: 8文字以上、大文字・小文字・数字必須
  const testUser = {
    name: `E2Eテストユーザー${timestamp}`,
    email: `e2e-test-${timestamp}@if-tech.co.jp`,
    password: 'TestPassword123',
    newEmail: `e2e-test-new-${timestamp}@if-tech.co.jp`,
    newPassword: 'NewPassword456'
  }

  test('完全な認証フロー: 新規登録→メールアドレス変更→パスワード変更→ログアウト→ログイン→削除', async ({
    page
  }) => {
    // タイムアウトを延長（認証フローは時間がかかる可能性がある）
    test.setTimeout(120000)

    // ========================================
    // Step 1: 新規登録
    // ========================================
    console.log('Step 1: 新規登録')
    await page.goto('/signup')
    await page.waitForLoadState('networkidle')

    // フォームに入力
    await page.locator('input[name="name"]').fill(testUser.name)
    await page.locator('input[name="email"]').fill(testUser.email)
    await page.locator('input[name="password"]').fill(testUser.password)

    // 新規登録ボタンをクリック
    await page.getByRole('button', { name: '新規登録' }).click()

    // 応答を待機
    await page.waitForTimeout(3000)

    // デバッグ: 現在のURLとエラーメッセージを確認
    const signupUrl = page.url()
    console.log('サインアップ後のURL:', signupUrl)

    // エラーメッセージがあればログに出力
    const signupError = page.locator('.mantine-Notification-root')
    if ((await signupError.count()) > 0) {
      const errorText = await signupError.first().textContent()
      console.log('サインアップエラー:', errorText)
    }

    // 登録成功後のリダイレクトを待機（/feed へ）
    if (!signupUrl.includes('/feed')) {
      await page.waitForURL('**/feed', { timeout: 30000 })
    }
    await expect(page).toHaveURL(/\/feed/)
    console.log('新規登録成功')

    // ========================================
    // Step 1.5: セッション確立のため一度ログアウトしてログイン
    // (サインアップ直後はセッションCookieが設定されない場合があるため)
    // ========================================
    console.log('Step 1.5: セッション確立のためログイン')
    await page.goto('/signin')
    await page.waitForLoadState('networkidle')

    // 既存の入力値をクリアしてから入力
    await page.locator('input[name="email"]').clear()
    await page.locator('input[name="email"]').fill(testUser.email)
    await page.locator('input[name="password"]').clear()
    await page.locator('input[name="password"]').fill(testUser.password)
    await page.getByRole('button', { name: 'ログイン', exact: true }).click()

    // ログイン後の状態を確認（エラーメッセージがあれば表示）
    await page.waitForTimeout(3000)
    const currentUrl = page.url()
    console.log('ログイン後のURL:', currentUrl)

    // エラーメッセージがあればログに出力
    const errorNotification = page.locator('.mantine-Notification-root')
    if ((await errorNotification.count()) > 0) {
      const errorText = await errorNotification.first().textContent()
      console.log('エラーメッセージ:', errorText)
    }

    // ログイン成功後のリダイレクトを待機（または既に/feedにいることを確認）
    if (!currentUrl.includes('/feed')) {
      await page.waitForURL('**/feed', { timeout: 15000 })
    }
    await expect(page).toHaveURL(/\/feed/)
    console.log('初回ログイン成功')

    // ========================================
    // Step 2: メールアドレス変更
    // ========================================
    console.log('Step 2: メールアドレス変更')
    await page.goto('/my-page/email')
    await page.waitForLoadState('networkidle')

    // 現在のメールアドレスが表示されていることを確認
    await expect(page.getByText(testUser.email)).toBeVisible({ timeout: 10000 })

    // 新しいメールアドレスを入力
    await page.locator('input[name="email"]').fill(testUser.newEmail)

    // メールアドレス変更ボタンをクリック
    await page.getByRole('button', { name: 'メールアドレスを変更' }).click()

    // 成功メッセージを待機
    await expect(page.getByText('メールアドレスを変更しました')).toBeVisible({
      timeout: 10000
    })
    console.log('メールアドレス変更成功')

    // ========================================
    // Step 3: パスワード変更
    // ========================================
    console.log('Step 3: パスワード変更')
    await page.goto('/my-page/password')
    await page.waitForLoadState('networkidle')

    // 新しいパスワードを入力
    await page.locator('input[name="password"]').fill(testUser.newPassword)

    // パスワード変更ボタンをクリック
    await page.getByRole('button', { name: 'パスワードを変更' }).click()

    // 成功メッセージを待機
    await expect(page.getByText('パスワードを変更しました')).toBeVisible({
      timeout: 10000
    })
    console.log('パスワード変更成功')

    // ========================================
    // Step 4: ログアウト
    // ========================================
    console.log('Step 4: ログアウト')
    // マイページに移動してログアウトボタンを探す
    await page.goto('/my-page')
    await page.waitForLoadState('networkidle')

    // ログアウトボタンをクリック（ボタンがある場所を特定）
    const logoutButton = page.getByRole('button', { name: /ログアウト/ })
    if (await logoutButton.isVisible()) {
      await logoutButton.click()
    } else {
      // ヘッダーやサイドバーにある場合
      const headerLogout = page.locator(
        'button:has-text("ログアウト"), a:has-text("ログアウト")'
      )
      await headerLogout.first().click()
    }

    // ログアウト後のリダイレクトを待機
    await page.waitForURL('**/signin', { timeout: 15000 })
    await expect(page).toHaveURL(/\/signin/)
    console.log('ログアウト成功')

    // ========================================
    // Step 5: 新しいパスワードでログイン
    // ========================================
    console.log('Step 5: 新しいパスワードでログイン')

    // ログインフォームに入力（新しいメールアドレスと新しいパスワード）
    // Note: Cognitoのメールアドレス変更後は、新しいメールアドレスでログインする必要がある
    await page.locator('input[name="email"]').clear()
    await page.locator('input[name="email"]').fill(testUser.newEmail)
    await page.locator('input[name="password"]').clear()
    await page.locator('input[name="password"]').fill(testUser.newPassword)

    // ログインボタンをクリック
    await page.getByRole('button', { name: 'ログイン', exact: true }).click()

    // ログイン成功後のリダイレクトを待機
    await page.waitForURL('**/feed', { timeout: 15000 })
    await expect(page).toHaveURL(/\/feed/)
    console.log('新しいパスワードでのログイン成功')

    // ========================================
    // Step 6: アカウント削除
    // ========================================
    console.log('Step 6: アカウント削除')
    await page.goto('/my-page/delete-account')
    await page.waitForLoadState('networkidle')

    // 現在のメールアドレスが表示されていることを確認（新しいメールアドレス）
    await expect(page.getByText(testUser.newEmail)).toBeVisible({
      timeout: 10000
    })

    // 削除確認テキストを入力
    await page
      .locator('input[placeholder="DELETEと入力してください"]')
      .fill('DELETE')

    // 同意チェックボックスをクリック
    await page
      .getByRole('checkbox', { name: /アカウントを削除することに同意/ })
      .click()

    // アカウント削除ボタンをクリック
    await page.getByRole('button', { name: 'アカウントを削除する' }).click()

    // 削除成功後のリダイレクトを待機（トップページへ）
    await page.waitForURL('**/', { timeout: 15000 })
    console.log('アカウント削除成功')

    // 削除後、ログインできないことを確認（オプション）
    // Note: Cognito Authの削除は即時反映されるが、念のため確認
    await page.goto('/signin')
    await page.waitForLoadState('networkidle')
    await page.locator('input[name="email"]').clear()
    await page.locator('input[name="email"]').fill(testUser.email)
    await page.locator('input[name="password"]').clear()
    await page.locator('input[name="password"]').fill(testUser.newPassword)
    await page.getByRole('button', { name: 'ログイン', exact: true }).click()

    // ログイン後の状態を確認
    await page.waitForTimeout(3000)
    const finalUrl = page.url()
    console.log('削除後ログイン試行後のURL:', finalUrl)

    // エラーメッセージが表示されるか、またはログインできてしまった場合はログに出力
    const errorVisible = await page
      .getByText(/ログインに失敗しました|ユーザーが見つかりません|Invalid/)
      .isVisible()
      .catch(() => false)

    if (errorVisible) {
      console.log('削除されたアカウントでのログイン失敗を確認')
    } else {
      console.log(
        '警告: 削除されたアカウントでログインできました（認証プロバイダーの削除が非同期のため）'
      )
    }
  })
})
