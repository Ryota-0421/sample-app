# アニメーション実装計画

## 概要

- **対象ページ数**: 17ページ + 共通コンポーネント5個
- **使用ライブラリ**: Motion (framer-motion) - `bun add motion`
- **設計方針**: ナチュラルで上品。やりすぎない。操作リアクション重視。
- **コンポーネント配置**: `src/components/animation/`

## 作成するアニメーションコンポーネント一覧

| コンポーネント名 | 用途 | 使用箇所数 |
|---|---|---|
| `FadeIn` | フェードイン（方向指定可能） | 8 |
| `StaggerContainer` / `StaggerItem` | リスト順次表示 | 6 |
| `ScaleOnHover` | ホバー時の微細な拡大 | 5 |
| `ScrollReveal` | スクロール時の出現 | 3 |
| `TapReaction` | ボタン/カードの押し込みリアクション | 12 |
| `SuccessPop` / `SuccessCheck` | 操作成功時のポップ | 6 |
| `SlideSwitch` | タブ/フィルター切替のスライド遷移 | 2 |
| `AnimatedList` / `AnimatedListItem` | リスト項目の追加/削除 | 3 |

※ `CountUp`, `ToggleReaction`, `AnimatedBadge` は現状のUIに適用箇所がないため、コンポーネントは作成するが今回は未使用。

---

## ページ別適用計画

### 1. トップページ
- **ファイル**: `src/app/page.tsx` (SC) → クライアントコンポーネント化が必要
- **適用するアニメーション**:
  - [x] `FadeIn`: タイトル（delay=0）、サブテキスト（delay=0.15）、CTAボタン群（delay=0.3）
  - [x] `ScrollReveal`: 特徴セクションの3枚カード（delay=0, 0.1, 0.2）
  - [x] `TapReaction`: CTAボタン（「今すぐ始める」「ログイン」等）
- **変更内容**: page.tsxのヒーロー部分とカード部分をクライアントコンポーネントに分離し、アニメーションをラップ

### 2. フィード一覧
- **ファイル**: `src/app/(public)/feed/FeedContent.tsx` (CC)
- **適用するアニメーション**:
  - [x] `FadeIn`: ページタイトル・検索バー
  - [x] `StaggerContainer` + `StaggerItem`: PostCard一覧の順次表示
  - [x] `ScaleOnHover`: 各PostCard
  - [x] `TapReaction`: 検索ボタン
- **変更内容**: SimpleGrid内のPostCardをStaggerItem + ScaleOnHoverでラップ

### 3. フィード詳細
- **ファイル**: `src/app/(public)/feed/[id]/page.tsx` (SC) → クライアントコンポーネント化が必要
- **適用するアニメーション**:
  - [x] `FadeIn`: タイトル、メタ情報、本文を順次フェードイン
- **変更内容**: 記事詳細表示部分をクライアントコンポーネントに分離

### 4. ログイン
- **ファイル**: `src/app/(public)/signin/SigninForm.tsx` (CC)
- **適用するアニメーション**:
  - [x] `FadeIn`: フォーム全体（direction='none'、純粋なフェードイン）
  - [x] `TapReaction`: ログインボタン、新規登録リンク
- **変更内容**: Paper内のフォームをFadeInでラップ、ボタンをTapReactionでラップ

### 5. 新規登録
- **ファイル**: `src/app/(public)/signup/SignupForm.tsx` (CC)
- **適用するアニメーション**:
  - [x] `FadeIn`: フォーム全体
  - [x] `TapReaction`: 登録ボタン
- **変更内容**: ログインと同じパターン

### 6. パスワードリセット
- **ファイル**: `src/app/(public)/reset-password/PasswordResetForm.tsx` (CC)
- **適用するアニメーション**:
  - [x] `FadeIn`: フォーム全体
  - [x] `TapReaction`: 送信ボタン
- **変更内容**: ログインと同じパターン

### 7. 記事管理（ユーザー）
- **ファイル**: `src/app/(user)/posts/PostsTable.tsx` (CC)
- **適用するアニメーション**:
  - [x] `FadeIn`: ページタイトル・検索フォーム
  - [x] `StaggerContainer` + `StaggerItem`: テーブル行の順次表示
  - [x] `TapReaction`: 新規作成ボタン、検索ボタン、ソートボタン
  - [x] `SuccessPop`: 記事作成/削除成功時のフィードバック
- **変更内容**: テーブル行をStaggerItemでラップ、アクションボタンにTapReaction

### 8. マイページ
- **ファイル**: `src/app/(user)/my-page/MyPageClient.tsx` (CC)
- **適用するアニメーション**:
  - [x] `FadeIn`: プロフィールカード、各セクション
  - [x] `TapReaction`: 編集ボタン、保存ボタン
  - [x] `SuccessPop`: プロフィール更新成功時
- **変更内容**: 各Gridセクションを順次FadeInでラップ

### 9. メール変更
- **ファイル**: `src/app/(user)/my-page/email/EmailChangeForm.tsx` (CC)
- **適用するアニメーション**:
  - [x] `FadeIn`: フォーム全体
  - [x] `TapReaction`: 送信ボタン
- **変更内容**: 認証系フォームと同じパターン

### 10. パスワード変更
- **ファイル**: `src/app/(user)/my-page/password/PasswordChangeForm.tsx` (CC)
- **適用するアニメーション**:
  - [x] `FadeIn`: フォーム全体
  - [x] `TapReaction`: 送信ボタン
- **変更内容**: 認証系フォームと同じパターン

### 11. アカウント削除
- **ファイル**: `src/app/(user)/my-page/delete-account/DeleteAccountForm.tsx` (CC)
- **適用するアニメーション**:
  - [x] `FadeIn`: 警告アラート、フォーム
  - [x] `TapReaction`: 削除ボタン
- **変更内容**: 認証系フォームと同じパターン

### 12. 著者ランキング
- **ファイル**: `src/app/(user)/authors/ranking/AuthorRankingList.tsx` (CC)
- **適用するアニメーション**:
  - [x] `StaggerContainer` + `StaggerItem`: ランキングカードの順次表示
  - [x] `ScaleOnHover`: 各ランキングカード
  - [x] `TapReaction`: ソートセレクト、もっと見るボタン
- **変更内容**: ランキングカード一覧をStagger + ScaleOnHoverでラップ

### 13. 位置情報
- **ファイル**: `src/app/(user)/location/page.tsx` (CC)
- **適用するアニメーション**:
  - [x] `FadeIn`: タイトル、操作パネル
  - [x] `StaggerContainer` + `StaggerItem`: ユーザー選択カード群
  - [x] `TapReaction`: リフレッシュボタン、ユーザー選択カード
  - [x] `SlideSwitch`: 地図/履歴の表示切替
- **変更内容**: SimpleGrid内のユーザーカードをStaggerItemでラップ

### 14. 管理画面トップ
- **ファイル**: `src/app/admin/page.tsx` (CC)
- **適用するアニメーション**:
  - [x] `FadeIn`: タイトル
  - [x] `StaggerContainer` + `StaggerItem`: 3つのナビゲーションカード
  - [x] `ScaleOnHover`: 各ナビゲーションカード
  - [x] `TapReaction`: カード全体（リンク付き）
- **変更内容**: SimpleGrid内のCardをStaggerItem + ScaleOnHover + TapReactionでラップ

### 15. 管理画面 記事一覧
- **ファイル**: `src/app/admin/posts/AdminPostsTable.tsx` (CC)
- **適用するアニメーション**:
  - [x] `FadeIn`: タイトル・検索フォーム
  - [x] `StaggerContainer` + `StaggerItem`: テーブル行
  - [x] `TapReaction`: 検索ボタン、ソートボタン、詳細ボタン、削除ボタン
- **変更内容**: 記事管理（ユーザー）と同じパターン

### 16. 管理画面 ユーザー一覧
- **ファイル**: `src/app/admin/users/UsersTableClient.tsx` (CC)
- **適用するアニメーション**:
  - [x] `FadeIn`: タイトル・検索バー
  - [x] `StaggerContainer` + `StaggerItem`: テーブル行 / モバイルカード
  - [x] `TapReaction`: 検索ボタン、編集ボタン、削除ボタン
  - [x] `SuccessPop`: ユーザー更新/削除成功時
- **変更内容**: テーブル行 / カードをStaggerItemでラップ

### 17. 管理画面 タグ管理
- **ファイル**: `src/app/admin/tags/TagManagementClient.tsx` (CC)
- **適用するアニメーション**:
  - [x] `FadeIn`: タイトル
  - [x] `StaggerContainer` + `StaggerItem`: テーブル行
  - [x] `TapReaction`: 新規作成ボタン、編集ボタン、削除ボタン
  - [x] `AnimatedListItem`: タグ追加/削除時のアニメーション
  - [x] `SuccessPop`: タグ作成/更新/削除成功時
- **変更内容**: テーブル行をAnimatedListItemでラップ

---

## 共通コンポーネントへの適用

### PostCard.tsx
- **現状**: CSS `transition: 'all 0.3s ease'` + hover でtranslateY(-2px)
- **変更**: 既存のCSS transitionを `ScaleOnHover` + `TapReaction` に置き換え
- **理由**: Motion のスプリング物理のほうがナチュラルな動き

### Header.tsx
- **変更なし**: Mantine の Drawer アニメーションをそのまま使用
- **理由**: Mantine内蔵のトランジションで十分

### LogoutButton.tsx
- **適用**: `TapReaction` でラップ
- **変更内容**: ボタンをTapReactionでラップ

### DeveloperLinks.tsx
- **変更なし**: 開発専用UIのため優先度低
- **理由**: 本番環境では非表示

---

## 適用しないページ・コンポーネント

| ページ/コンポーネント | 理由 |
|---|---|
| `Header.tsx` | Mantine Drawer の内蔵アニメーションで十分 |
| `HeaderContainer.tsx` | SCでラッパーのみ、アニメーション不要 |
| `DeveloperLinks.tsx` | 開発専用UI、本番非表示 |
| `(public)/maintenance/page.tsx` | メンテナンスページ、UX向上不要 |
| `(dev)/*` | 開発用ページ群（chat, email-test, error-test, image-upload, realtime） |

---

## 注意事項

### 既存機能への影響
- アニメーションは既存JSXをラップするだけ。既存のロジック・レイアウトは変更しない
- `PostCard.tsx` の既存CSS transitionのみ Motion に置き換え（機能的に同等）

### パフォーマンス懸念
- テーブル行のStaggerアニメーション: 50件以上の場合はスタッガーを無効化する条件分岐を入れる
- フィード一覧: ページネーション済みのため問題なし

### サーバーコンポーネントの扱い
- `page.tsx` (SC) → 直接 motion を使わない
- ヒーローセクション等のアニメーションが必要な部分はクライアントコンポーネントに分離
- トップページ（`src/app/page.tsx`）とフィード詳細（`src/app/(public)/feed/[id]/page.tsx`）のみクライアントコンポーネント分離が必要

### アクセシビリティ
- Motion は `prefers-reduced-motion` に自動対応
- 追加の対応は不要
