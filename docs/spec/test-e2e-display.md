# E2E表示テスト計画書

## テスト概要
全画面のE2E表示テストを実施し、各ページの主要要素が正しく表示されることを確認する。
各テストケースでPC版（1280x1080）とモバイル版（390x844）のスクリーンショットを取得する。

## ページ一覧と実装状況

### 公開ページ（認証不要）

| 画面ID | 画面名 | URL | 実装状況 | テスト状況 |
|--------|--------|-----|----------|-----------|
| SCN-013 | トップページ | / | ✅ 実装済み | ✅ テスト済み |
| SCN-001 | ログイン画面 | /signin | ✅ 実装済み | ✅ テスト済み |
| SCN-002 | サインアップ画面 | /signup | ✅ 実装済み | ✅ テスト済み |
| - | 管理者サインアップ画面 | /signup-admin-7f8a9b3c4e2d1a6f | ✅ 実装済み | ✅ テスト済み |
| SCN-003 | パスワードリセット画面 | /reset-password | ✅ 実装済み | ✅ テスト済み |
| SCN-009 | 投稿一覧画面（公開フィード） | /feed | ✅ 実装済み | ✅ テスト済み |
| SCN-010 | 投稿詳細画面 | /feed/[id] | ✅ 実装済み | ✅ テスト済み |
| SCN-015 | メンテナンス画面 | /maintenance | ✅ 実装済み | ✅ テスト済み |

### ユーザーページ（認証必要）

| 画面ID | 画面名 | URL | 実装状況 | テスト状況 |
|--------|--------|-----|----------|-----------|
| SCN-004 | マイページ | /my-page | ✅ 実装済み | ✅ テスト済み |
| - | メールアドレス変更 | /my-page/email | ✅ 実装済み | ✅ テスト済み |
| - | パスワード変更 | /my-page/password | ✅ 実装済み | ✅ テスト済み |
| - | アカウント削除 | /my-page/delete-account | ✅ 実装済み | ✅ テスト済み |
| SCN-008/009/011 | 投稿ページ | /posts | ✅ 実装済み | ✅ テスト済み |
| - | 著者ランキング | /authors/ranking | ✅ 実装済み | ✅ テスト済み |
| - | 位置情報ページ | /location | ✅ 実装済み | ✅ テスト済み |

### 管理者ページ（管理者のみ）

| 画面ID | 画面名 | URL | 実装状況 | テスト状況 |
|--------|--------|-----|----------|-----------|
| SCN-014 | 管理ダッシュボード | /admin | ✅ 実装済み | ✅ テスト済み |
| SCN-006/007 | ユーザー管理 | /admin/users | ✅ 実装済み | ✅ テスト済み |
| - | 投稿管理 | /admin/posts | ✅ 実装済み | ✅ テスト済み |
| - | タグ管理 | /admin/tags | ✅ 実装済み | ✅ テスト済み |

### 開発用ページ（開発者のみ）※テスト対象外

| 画面ID | 画面名 | URL | 実装状況 | テスト状況 |
|--------|--------|-----|----------|-----------|
| SCN-012 | リアルタイム画面 | /realtime | ✅ 実装済み | ⚠️ 未テスト（開発用） |
| - | 画像アップロード | /image-upload | ✅ 実装済み | ⚠️ 未テスト（開発用） |
| - | チャット | /chat | ✅ 実装済み | ⚠️ 未テスト（開発用） |
| - | メールテスト | /email-test | ✅ 実装済み | ⚠️ 未テスト（開発用） |
| - | エラーテスト | /error-test | ✅ 実装済み | ⚠️ 未テスト（開発用） |

## 未実装ページ（画面仕様書に記載されているが未実装）

| 画面ID | 画面名 | URL | 備考 |
|--------|--------|-----|------|
| SCN-005 | プロファイル編集画面 | /my-page/edit | マイページで直接編集する形式のため、専用ページなし |
| SCN-016 | 404画面 | /404 | Next.jsのデフォルト404ページを使用 |
| SCN-017 | 500画面 | /500 | Next.jsのデフォルトエラーページを使用 |
| SCN-018 | コンポーネントテスト | /test | 未実装 |

## テスト対象外ページ

以下のページはテスト対象外とする：
- `/api/*`（APIエンドポイント）
- `/dev/*`（開発用ページ：/realtime, /image-upload, /chat, /email-test, /error-test）
- レイアウトファイルのみ（page.tsxがないディレクトリ）

## テスト対象ページの詳細

### 未テストページ

#### 1. 投稿詳細画面（/feed/[id]）

**テスト内容**:
- ページが正しく表示される
- 記事タイトルが表示される
- 記事本文が表示される
- 作者情報が表示される

**スクリーンショット**:
- `public-feed-detail.png`（PC）
- `mobile-public-feed-detail.png`（モバイル）

#### 2. 位置情報ページ（/location）

**テスト内容**:
- ページが正しく表示される
- 地図コンポーネントが表示される（または地図用プレースホルダー）

**スクリーンショット**:
- `user-location.png`（PC）
- `mobile-user-location.png`（モバイル）

## 画面状態テストの追加計画

各ページで以下の状態パターンのスクリーンショットを取得する：

### 1. バリデーションエラー状態

#### ログイン画面（/signin）
- 空欄エラー: `public-signin-error-empty.png`
- メール形式エラー: `public-signin-error-invalid-email.png`

#### サインアップ画面（/signup）
- 空欄エラー: `public-signup-error-empty.png`
- パスワード不一致: `public-signup-error-password-mismatch.png`
- パスワード長さエラー: `public-signup-error-password-short.png`

#### マイページ - メールアドレス変更（/my-page/email）
- 空欄エラー: `user-my-page-email-error-empty.png`
- メール形式エラー: `user-my-page-email-error-invalid.png`

#### マイページ - パスワード変更（/my-page/password）
- 空欄エラー: `user-my-page-password-error-empty.png`
- パスワード長さエラー: `user-my-page-password-error-short.png`

### 2. 確認・入力状態

#### マイページ - アカウント削除（/my-page/delete-account）
- 確認テキスト入力済み＋チェック済み: `user-my-page-delete-account-ready.png`
- 確認テキスト不一致エラー: `user-my-page-delete-account-error.png`

### 3. 入力済み状態

#### ログイン画面（/signin）
- 入力済み: `public-signin-filled.png`

#### サインアップ画面（/signup）
- 入力済み: `public-signup-filled.png`

### 4. フィルター・検索状態

#### 管理者 - ユーザー管理（/admin/users）
- 検索適用: `admin-users-search.png`

#### 管理者 - 投稿管理（/admin/posts）
- フィルター適用: `admin-posts-filter.png`

## テストファイル構成

```
e2e/displayTest/
├── public-pages.spec.ts    # 公開ページ（既存）
├── user-pages.spec.ts      # ユーザーページ（既存）
├── admin-pages.spec.ts     # 管理者ページ（既存）
└── dev-pages.spec.ts       # 開発用ページ（既存）
```

## 現在の実装状況

### ✅ 実装済み: 基本表示テスト
- 全19ページの基本表示テスト
- 一部ページの入力済み状態テスト
  - ログイン画面
  - サインアップ画面
  - マイページ - メールアドレス変更

### 🔄 追加実装が必要: 画面状態パターンのテスト
1. **バリデーションエラー状態**
2. **モーダル表示状態**
3. **フィルター・検索状態**

## 次のステップ

1. ✅ 画面一覧の洗い出し完了
2. ✅ 全ページの基本表示テスト実装完了
3. 🔄 画面状態パターンのテストケース追加
   - バリデーションエラー状態
   - モーダル表示状態
   - フィルター・検索状態
4. 🔄 全テスト実行とスクリーンショット取得
5. 🔄 テスト結果の検証

## テスト対象ページ一覧（全24ページ）

### 公開ページ（認証不要）- 7ページ
1. `/` - トップページ
2. `/signin` - ログイン画面
3. `/signup` - サインアップ画面
4. `/signup-admin-7f8a9b3c4e2d1a6f` - 管理者サインアップ画面
5. `/reset-password` - パスワードリセット画面
6. `/feed` - 投稿一覧画面（公開フィード）
7. `/feed/[id]` - 投稿詳細画面
8. `/maintenance` - メンテナンス画面

### ユーザーページ（認証必要）- 7ページ
1. `/my-page` - マイページ
2. `/my-page/email` - メールアドレス変更
3. `/my-page/password` - パスワード変更
4. `/my-page/delete-account` - アカウント削除
5. `/posts` - 投稿ページ
6. `/authors/ranking` - 著者ランキング
7. `/location` - 位置情報ページ

### 管理者ページ（管理者のみ）- 4ページ
1. `/admin` - 管理ダッシュボード
2. `/admin/users` - ユーザー管理
3. `/admin/posts` - 投稿管理
4. `/admin/tags` - タグ管理

### 開発用ページ（テスト対象外）- 5ページ
1. `/realtime` - リアルタイム画面
2. `/image-upload` - 画像アップロード
3. `/chat` - チャット
4. `/email-test` - メールテスト
5. `/error-test` - エラーテスト

## 注意事項

- スクリーンショットは `screenshots/` ディレクトリに保存される
- 各テストケースでPC版（1280x1080）とモバイル版（390x844）の両方を取得
- 命名規則: `{device}-{role}-{page-name}-{state}.png`
  - device: `pc` または `mobile`（プレフィックスなし）
  - role: `public`, `user`, `admin`, `dev`
  - page-name: URL パスをベースにした名前
  - state: 画面の状態（省略可）

## 追加実装すべきテストケース

### 1. バリデーションエラー状態のテスト

#### 公開ページ

**ログイン画面（/signin）**:
- [ ] 空欄エラー: 何も入力せずにsubmit → エラーメッセージ表示
  - スクリーンショット: `public-signin-error-empty`
- [ ] メール形式エラー: 不正なメール形式で入力 → エラーメッセージ表示
  - スクリーンショット: `public-signin-error-invalid-email`

**サインアップ画面（/signup）**:
- [ ] 空欄エラー: 何も入力せずにsubmit → エラーメッセージ表示
  - スクリーンショット: `public-signup-error-empty`
- [ ] メール形式エラー: 不正なメール形式で入力 → エラーメッセージ表示
  - スクリーンショット: `public-signup-error-invalid-email`
- [ ] パスワード長さエラー: 短すぎるパスワードで入力 → エラーメッセージ表示
  - スクリーンショット: `public-signup-error-password-short`

**パスワードリセット画面（/reset-password）**:
- [ ] 空欄エラー: 何も入力せずにsubmit → エラーメッセージ表示
  - スクリーンショット: `public-reset-password-error-empty`
- [ ] メール形式エラー: 不正なメール形式で入力 → エラーメッセージ表示
  - スクリーンショット: `public-reset-password-error-invalid-email`

#### ユーザーページ

**マイページ - メールアドレス変更（/my-page/email）**:
- [ ] 空欄エラー: 何も入力せずにsubmit → エラーメッセージ表示
  - スクリーンショット: `user-my-page-email-error-empty`
- [ ] メール形式エラー: 不正なメール形式で入力 → エラーメッセージ表示
  - スクリーンショット: `user-my-page-email-error-invalid`

**マイページ - パスワード変更（/my-page/password）**:
- [ ] 空欄エラー: 何も入力せずにsubmit → エラーメッセージ表示
  - スクリーンショット: `user-my-page-password-error-empty`
- [ ] パスワード長さエラー: 短すぎるパスワードで入力 → エラーメッセージ表示
  - スクリーンショット: `user-my-page-password-error-short`

**マイページ - アカウント削除（/my-page/delete-account）**:
- [ ] 確認テキスト不一致エラー: 誤ったテキストを入力 → エラーメッセージ表示
  - スクリーンショット: `user-my-page-delete-account-error`
- [ ] 確認テキスト入力済み＋チェック済み状態
  - スクリーンショット: `user-my-page-delete-account-ready`

### 2. フィルター・検索状態のテスト

#### 管理者ページ

**ユーザー管理（/admin/users）**:
- [ ] 検索適用: 検索ボックスに入力して検索実行
  - スクリーンショット: `admin-users-search`

**投稿管理（/admin/posts）**:
- [ ] フィルター適用: フィルターを適用した状態
  - スクリーンショット: `admin-posts-filter`

### 3. 実装済みのテストケース

#### 基本表示テスト（全19ページ）
- [x] すべてのページの基本表示確認完了

#### 入力済み状態テスト
- [x] ログイン画面 - 入力済み: `public-signin-filled`
- [x] サインアップ画面 - 入力済み: `public-signup-filled`
- [x] マイページ - メールアドレス変更 - 入力済み: `user-my-page-email-filled`

## デモアカウント
テスト時に使用するアカウントconst/testAccounts.tsを参照