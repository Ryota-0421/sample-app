# コードレビュー 2025年1月26日

## レビュー範囲

### src/
- [x] app/
  - [x] admin/
    - [x] posts/
      - [x] _components/AdminPostsTableClient.tsx
      - [x] page.tsx
    - [x] tags/
      - [x] _components/TagManagementClient.tsx
      - [x] page.tsx
    - [x] users/
      - [x] _components/DeleteUserButton.tsx
      - [x] _components/UsersTableClient.tsx
      - [x] _components/UpdateUserForm.tsx
      - [x] page.tsx
    - [x] layout.tsx
    - [x] page.tsx
  - [x] (user)/
    - [x] posts/
      - [x] _components/CreatePostSection.tsx
      - [x] _components/PostsTableClient.tsx
      - [x] _components/CreatePostForm.tsx
      - [x] _components/DeletePostButton.tsx
      - [x] _components/UpdatePostForm.tsx
      - [x] page.tsx
    - [x] authors/
      - [x] ranking/
        - [x] _components/AuthorRankingList.tsx
        - [x] page.tsx
    - [x] my-page/
      - [x] _components/myPage.tsx
      - [x] _components/AccountInfo.tsx
      - [x] _components/MyPostsClient.tsx
      - [x] _components/ProfileEditForm.tsx
      - [x] _components/ProfileCard.tsx
      - [x] _components/AccountSettings.tsx
      - [x] page.tsx
      - [x] password/
        - [x] _components/PasswordChangeForm.tsx
        - [x] page.tsx
      - [x] email/
        - [x] _components/EmailChangeForm.tsx
        - [x] page.tsx
      - [x] delete-account/
        - [x] _components/DeleteAccountForm.tsx
        - [x] page.tsx
    - [x] layout.tsx
  - [x] (public)/
    - [x] signup/
      - [x] _component/SignupForm.tsx
      - [x] page.tsx
    - [x] signin/
      - [x] _component/SigninForm.tsx
      - [x] page.tsx
    - [x] feed/
      - [x] _components/FeedContent.tsx
      - [x] [id]/page.tsx
      - [x] page.tsx
    - [x] reset-password/
      - [x] _components/PasswordResetForm.tsx
      - [x] page.tsx
    - [x] maintenance/page.tsx
    - [x] signup-admin-7f8a9b3c4e2d1a6f/
      - [x] _component/AdminSignupForm.tsx
      - [x] page.tsx
    - [x] layout.tsx
  - [x] (dev)/
    - [x] image-upload/
      - [x] _components/VercelBlobUploadContent.tsx
      - [x] _components/ImageUploadTabs.tsx
      - [x] _components/SupabaseImageUploadContent.tsx
      - [x] page.tsx
    - [x] chat/
      - [x] _components/ChatContent.tsx
      - [x] hooks/useAblyChat.ts
      - [x] page.tsx
    - [x] email-test/
      - [x] _components/EmailTestContent.tsx
      - [x] page.tsx
    - [x] realtime/
      - [x] _components/realtime.tsx
      - [x] page.tsx
    - [x] error-test/
      - [x] _components/ErrorTestContent.tsx
      - [x] page.tsx
    - [x] layout.tsx
  - [x] api/
    - [x] auth/
      - [x] set-session/route.ts
      - [x] signout/route.ts
      - [x] callback/route.ts
    - [x] ably/token/route.ts
    - [x] trpc/
      - [x] panel/route.ts
      - [x] [trpc]/route.ts
    - [x] health/route.ts
    - [x] cron/route.ts
  - [x] layout.tsx
  - [x] page.tsx
  - [x] globals.css
- [x] components/
  - [x] LogoutButton.tsx
  - [x] HeaderContainer.tsx
  - [x] FloatingThemeSelector.tsx
  - [x] DeveloperLinks.tsx
  - [x] ThemeProvider.tsx
  - [x] Header.tsx
  - [x] Sidebar.tsx
- [x] hooks/
  - [x] useThemeConfig.ts
  - [x] supabaseMethod.ts
- [x] const/
  - [x] pagination.ts
  - [x] ui.ts
  - [x] config.ts
- [x] serverActions/
  - [x] supabaseAuth.ts
- [x] theme/
  - [x] index.ts
  - [x] themeColors.ts
- [x] util/
  - [x] notification.ts
- [x] test/
  - [x] main.test.ts
- [x] middleware.ts

## 修正点チェックリスト

### 優先度: 高
- [x] src/app/(public)/signin/_component/SigninForm.tsx - フォームバリデーションを@schemaを使わずローカル定義している → ~/schema/authから適切にインポートするよう修正
- [x] src/app/(public)/signup/_component/SignupForm.tsx - フォームバリデーションをローカル定義している → ~/schema/authから適切にインポートするよう修正
- [x] src/app/(public)/signup-admin-7f8a9b3c4e2d1a6f/_component/AdminSignupForm.tsx - フォームバリデーションをローカル定義している → signUpSchemaを拡張して使用するよう修正
- [ ] src/components/DeveloperLinks.tsx (399行目) - any型使用（biome-ignoreで許可済みだが改善の余地あり）

### 優先度: 中
- [x] src/components/Sidebar.tsx - styleプロップスの多用（Mantineユーティリティに置き換え推奨） → List、Divider、Text、fz等のMantineユーティリティに置き換え
- [x] src/components/Header.tsx - styleプロップス使用 → Text componentでリンクを実装、td="none"等のユーティリティ使用
- [x] src/components/DeveloperLinks.tsx - styleプロップスの多用 → w、h、mah、flex等のMantineユーティリティに置き換え（一部のみ）
- [x] src/app/(dev)/layout.tsx (12-23行目) - styleプロップスの使用（Mantineユーティリティに置き換え推奨） → Flex、w、p等のユーティリティに置き換え
- [x] src/hooks/useThemeConfig.ts (24行目) - console.error使用（開発環境判定なし） → isProd判定追加
- [x] src/components/ThemeProvider.tsx (36, 52行目) - console.error使用（開発環境判定なし） → isProd判定追加
- [x] src/app/(user)/my-page/_components/myPage.tsx (45行目) - console.error使用 → サーバーコンポーネントのため削除

### 優先度: 低
- [ ] src/app/(dev)/realtime/_components/realtime.tsx (210行目) - console.log使用（開発用ディレクトリ）
- [ ] src/app/(dev)/chat/hooks/useAblyChat.ts (149行目) - console.error使用（開発用ディレクトリ）
- [ ] src/app/api/ably/token/route.ts (16, 44行目) - console.warn, console.error使用
- [ ] src/app/api/cron/route.ts (7行目) - console.log使用
- [ ] src/middleware.ts (41行目) - console.log使用（開発環境判定あり）

### 優先度: 極低
- [ ] サーバーコンポーネントの適切な使用の確認（全page.tsx）
- [ ] クライアントコンポーネントの最適な分離の確認

## 修正済み項目

### 2025年1月26日
1. **src/app/(public)/signin/_component/SigninForm.tsx**
   - ローカルで定義していたZodスキーマを削除
   - ~/schema/authからsignInSchemaを適切にインポートするよう修正
   - 型定義もSignInSchemaに統一

2. **src/app/(public)/signup/_component/SignupForm.tsx**
   - ローカルで定義していたZodスキーマを削除
   - ~/schema/authからsignUpSchemaを適切にインポートするよう修正
   - 型定義もSignUpSchemaに統一

3. **src/app/(public)/signup-admin-7f8a9b3c4e2d1a6f/_component/AdminSignupForm.tsx**
   - ローカルで定義していたZodスキーマを削除
   - signUpSchemaを拡張してroleフィールドを追加
   - スキーマの再利用性を向上

4. **src/hooks/useThemeConfig.ts**
   - console.errorに開発環境判定を追加（!isProdの場合のみ出力）

5. **src/components/ThemeProvider.tsx**
   - 2箇所のconsole.errorに開発環境判定を追加（!isProdの場合のみ出力）

6. **src/app/(user)/my-page/_components/myPage.tsx**
   - サーバーコンポーネントのためconsole.errorを削除
   - エラーハンドリングのコメントを追加

7. **src/components/Sidebar.tsx**
   - styleプロップスをMantineユーティリティに置き換え
   - List、List.Item、Dividerコンポーネント使用
   - fzプロップで font-size設定

8. **src/components/Header.tsx**
   - Link要素をText componentに変更
   - td="none"、c="inherit"等のユーティリティ使用

9. **src/app/(dev)/layout.tsx**
   - Flexコンポーネント使用
   - w、p、mih等のユーティリティプロップス使用

10. **src/components/DeveloperLinks.tsx**
    - w、h、mah、flex等のユーティリティに部分的に置き換え
    - boxShadowスタイルを削除（shadow="xl"で代替）

### 型チェック・フォーマット
- ✅ TypeScript型チェック: パス（エラーなし）
- ✅ Biomeフォーマット: 適用済み（修正不要）

## 良いプラクティス（継続推奨）

### アーキテクチャ
- ✅ **サーバー/クライアントコンポーネントの分離**: 適切に分離されている
- ✅ **共通スキーマの活用**: ~/schemaにバリデーションスキーマを集約
- ✅ **tRPCの活用**: 型安全なAPIクライアントの実装

### UI/UX
- ✅ **Mantineコンポーネントの活用**: UIコンポーネントの統一性
- ✅ **定数の活用**: PAGINATION, UI_CONSTANTSなどの定数化
- ✅ **エラーハンドリング**: notifications.showでユーザーフレンドリーなエラー表示

### コード品質
- ✅ **TypeScript厳密型**: any型の使用を最小限に抑制（biome-ignoreで管理）
- ✅ **React Hook Formの活用**: フォーム管理とバリデーション
- ✅ **環境変数での制御**: isProdを使った環境別制御

## 総評

src/ディレクトリのコードレビューを完了しました。全体的にコード品質は高く、React/Next.jsのベストプラクティスに従った実装がされています。

**特に優れている点：**
- サーバー/クライアントコンポーネントの適切な分離
- 共通スキーマを活用した一貫性のあるバリデーション
- Mantineを活用した統一感のあるUI
- 型安全性の高い実装

**改善提案（今回未対応）：**
- styleプロップスのMantineユーティリティへの置き換え（優先度中）
- any型の完全排除（優先度低）
- 開発用ディレクトリのログ最適化（優先度低）

---

## native/ ディレクトリレビュー

### レビュー範囲
- [x] app/
  - [x] _layout.tsx
  - [x] (public)/signin/_components/SignInForm.tsx
  - [x] (public)/signup/_components/SignUpForm.tsx
  - [x] (auth)/(tabs)/各種ページ
- [x] components/
  - [x] Auth.tsx
  - [x] Account.tsx
  - [x] ExternalLink.tsx
- [x] hooks/
  - [x] useTRPCErrorHandling.ts
  - [x] useErrorHandler.ts
  - [x] useAuth.ts
  - [x] useNotifications.ts
  - [x] useToast.ts
- [x] lib/
  - [x] trpc.tsx
  - [x] notification.ts

### 優先度: 高（型安全性・エラー）
- [x] native/components/Auth.tsx - フォームバリデーションをローカル定義している → 共有スキーマから使用するよう修正済み
- [x] native/components/Account.tsx - プロファイルスキーマをローカル定義している → userUpdateFromNativeSchemaを使用するよう修正済み
- [x] native/app/(public)/signup/_components/SignUpForm.tsx - Zodスキーマを使用せず手動バリデーション → react-hook-form + signUpSchemaに統一済み
- [x] native/app/(public)/signin/_components/SignInForm.tsx - デフォルト値のハードコード → __DEV__フラグで制御するよう修正済み
- [x] native/components/Auth.tsx - デフォルト値のハードコード → __DEV__フラグで制御するよう修正済み

### 優先度: 中（コーディング規約）
- [ ] native/lib/trpc.tsx (90行目) - any型使用（biome-ignoreで許可済み）
- [ ] native/lib/trpc.tsx (136行目) - console.log使用（デバッグ用）
- [ ] native/lib/notification.ts - 複数のconsole.log/error使用
- [ ] native/hooks/useTRPCErrorHandling.ts - console.error使用（エラーログ用）
- [ ] native/hooks/useAuth.ts (305行目) - console.error使用
- [ ] native/hooks/useNotifications.ts - 複数のconsole.log使用（デバッグ用）
- [ ] native/app/(auth)/(tabs)/notifications/index.tsx - console.log使用

### 優先度: 低（最適化）
- [ ] コンポーネントの適切なメモ化（React.memo、useMemo、useCallback）
- [ ] FlatListでのgetItemLayout実装
- [ ] 画像の最適化（Expo Image使用）

### native/レビュー結果

#### 良いプラクティス
- ✅ **Tamagui UI採用**: UIコンポーネントの統一性が保たれている
- ✅ **Expo Router活用**: ファイルベースルーティングで構造が明確
- ✅ **型安全性**: ほぼ全体でTypeScriptの型定義が適切
- ✅ **カスタムフック**: エラーハンドリング、認証、通知などロジックを適切に分離
- ✅ **tRPC統合**: Web版と同じAPI定義で型安全な通信

#### 改善が必要な点
1. **スキーマの統一性**:
   - Auth.tsx、Account.tsx、SignUpForm.tsxでローカルにZodスキーマを定義
   - ~/schema/から共有スキーマを使用すべき

2. **バリデーション方法の不統一**:
   - SignInForm.tsx: react-hook-form + Zod (良い実装)
   - SignUpForm.tsx: 手動バリデーション (改善必要)
   - Auth.tsx: react-hook-form + ローカルZod (スキーマのみ改善必要)

3. **ログ出力の環境判定なし**:
   - 開発環境判定なしにconsole.log/errorを使用
   - __DEV__フラグでの制御が必要

4. **デフォルト認証情報のハードコード**:
   - Auth.tsx、SignInForm.tsxにテスト用メールアドレス・パスワードがハードコード
   - 環境変数または開発環境でのみ使用するよう改善

## 修正済み項目

### native/ディレクトリ（2025年1月26日）

1. **native/components/Auth.tsx**
   - ローカルで定義していたZodスキーマを削除
   - ~/schema/authからsignInSchemaを適切にインポート
   - デフォルト値を__DEV__フラグで制御

2. **native/components/Account.tsx**
   - ローカルで定義していたプロファイルスキーマを削除
   - ~/schema/userからuserUpdateFromNativeSchemaを適切にインポート
   - 未使用のsessionパラメータに_プレフィックスを追加

3. **native/app/(public)/signup/_components/SignUpForm.tsx**
   - 手動バリデーションからreact-hook-form + Zodに統一
   - signUpSchemaを拡張してconfirmPasswordフィールドを追加
   - Controller経由でフォームフィールドを管理
   - 未使用のwatch関数を削除

4. **native/app/(public)/signin/_components/SignInForm.tsx**
   - デフォルト値を__DEV__フラグで開発環境でのみ使用するよう修正
   - ~/schema/authから共有スキーマをインポート

5. **native/babel.config.js**
   - `~`エイリアスを追加して親ディレクトリ（プロジェクトルート）を参照可能に
   - これによりnativeから~/schemaのインポートが可能に