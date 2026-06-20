# テストパターン リファレンス

## テストケーステンプレート

テストケースは `docs/spec/test-e2e/[ページ名].md` にまとめる。

```md
# [ページ名] E2Eテストケース

## 表示テスト
- [ ] TC-001: ページが正常に表示される（PC）
- [ ] TC-002: ページが正常に表示される（モバイル）
- [ ] TC-003: データ0件時に空メッセージが表示される

## 機能テスト
- [ ] TC-010: 一覧データが正しく表示される
- [ ] TC-011: 新規作成フォームからデータを作成できる
- [ ] TC-012: 作成後に一覧に反映される

## バリデーションテスト
- [ ] TC-020: 必須項目が空欄の場合にエラーが表示される
- [ ] TC-021: メール形式が不正な場合にエラーが表示される
```

### テストケース観点チェックリスト

**表示テスト:**
- ページが正しく表示されるか（PC・モバイル）
- 各UI要素（ボタン、入力欄、テーブル等）が表示されるか
- ローディング状態が表示されるか
- データ0件時の空表示が正しいか

**機能テスト:**
- 一覧: データが正しく一覧表示されるか
- 詳細: IDに対応するデータが表示されるか
- 作成: フォーム送信でデータが作成されるか
- 更新: 編集フォームでデータが更新されるか
- 削除: 削除操作でデータが消えるか
- ページネーション/ソート/フィルターが動作するか

**バリデーションテスト:**
- 必須項目が空の場合にエラーが出るか
- 不正な形式（メール形式等）でエラーが出るか
- 文字数制限を超えた場合にエラーが出るか

**認証・認可テスト:**
- 未ログインでアクセスした場合のリダイレクト
- 権限不足の場合のエラー表示

---

## テストファイル構成

```
e2e/
├── fixtures.ts           # 共通フィクスチャ（認証等）
├── displayTest/          # 表示テスト
│   ├── public-pages.spec.ts
│   ├── user-pages.spec.ts
│   └── admin-pages.spec.ts
└── featureTest/          # 機能テスト
    └── [ページ名].spec.ts
```

---

## テストコードパターン

### 表示テスト

```ts
import { test, expect } from '../fixtures'

test.describe('[ページ名] 表示テスト', () => {
  test('TC-001: ページが正常に表示される', async ({ page }) => {
    await page.goto('/xxx')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('body')).toBeVisible()
    // PC スクリーンショット
    await page.setViewportSize({ width: 1280, height: 1080 })
    await page.screenshot({ path: 'screenshot/xxx-pc.png', fullPage: true })
    // モバイル スクリーンショット
    await page.setViewportSize({ width: 390, height: 844 })
    await page.screenshot({ path: 'screenshot/xxx-mobile.png', fullPage: true })
  })
})
```

### 機能テスト（CRUD操作）

```ts
test.describe('[ページ名] 機能テスト', () => {
  test('TC-010: データを新規作成できる', async ({ userPage: page }) => {
    await page.goto('/xxx/new')
    await page.fill('input[name="title"]', 'テスト記事')
    await page.fill('textarea[name="content"]', 'テスト本文')
    await page.click('button[type="submit"]')
    // 成功通知の確認
    await expect(page.locator('text=作成しました')).toBeVisible()
    // 一覧に反映されたか確認
    await page.goto('/xxx')
    await expect(page.locator('text=テスト記事')).toBeVisible()
  })
})
```

### バリデーションテスト

```ts
test('TC-020: 必須項目が空欄でエラー表示', async ({ userPage: page }) => {
  await page.goto('/xxx/new')
  await page.click('button[type="submit"]')
  await page.waitForTimeout(500)
  await expect(page.locator('text=/必須|入力してください/')).toBeVisible()
})
```

---

## テスト実行コマンド

```bash
# 対象テストのみ実行
bunx playwright test e2e/featureTest/[ページ名].spec.ts

# ヘッドありモード（デバッグ用）
bunx playwright test --headed

# 全E2Eテスト実行
bunx playwright test
```

## 失敗テストの修正フロー

テストが失敗した場合：
1. スクリーンショットやエラーログで原因を特定
2. **テストコードの問題** → テストを修正
3. **実装の問題** → ソースコードを修正してPhase 4（品質チェック）から再実行
