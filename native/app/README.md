# App Directory Structure

React Native (Expo Router) アプリケーションのディレクトリ構造です。

## フォルダ構造のルール

各画面は以下の構造に従います：
- `xxx/index.tsx` - メイン画面のコンポーネント
- `xxx/_ComponentA.tsx` - 画面専用のコンポーネント（`_` プレフィックス＋アッパーキャメルケース）

> **Note:** Expo Routerでは `_` プレフィックスがないファイルはルートとして認識されるため、コンポーネントファイルには必ず `_` を付ける

## ディレクトリ構成例

```
app/
├── (auth)/                     # 認証が必要な画面
│   ├── _layout.tsx             # 認証チェックとリダイレクト
│   └── (tabs)/                 # タブナビゲーション
│       ├── _layout.tsx         # タブレイアウト定義
│       ├── feed/               # フィード画面
│       │   ├── index.tsx
│       │   ├── _FeedCard.tsx
│       │   └── create-post/        # 投稿作成画面
│       │       ├── index.tsx
│       │       ├── _CreatePostHeader.tsx
│       │       └── _CreatePostForm.tsx
│       ├── search/                 # 検索画面
│       │   ├── index.tsx
│       │   ├── _SearchBar.tsx
│       │   └── _SearchResults.tsx
│       ├── notifications/          # 通知画面
│       │   ├── index.tsx
│       │   ├── _NotificationStatus.tsx
│       │   └── _NotificationSettings.tsx
│       └── profile/                # プロフィール画面
│           ├── index.tsx
│           ├── _ProfileHeader.tsx
│           └── _ProfileMenu.tsx
│
├── (public)/                    # 認証不要の公開画面
│   ├── _layout.tsx             # パブリックレイアウト定義
│   ├── feed/                   # 公開フィード
│   │   ├── index.tsx
│   │   ├── _FeedHeader.tsx
│   │   ├── _FeedItem.tsx
│   │   └── _FeedPagination.tsx
│   ├── signin/                 # サインイン画面
│   │   ├── index.tsx
│   │   └── _SignInForm.tsx
│   ├── signup/                 # サインアップ画面
│   │   ├── index.tsx
│   │   └── _SignUpForm.tsx
│   └── reset-password/         # パスワードリセット画面
│       ├── index.tsx
│       └── _ResetPasswordForm.tsx
│
│
├── _layout.tsx                 # ルートレイアウト
├── +not-found.tsx             # 404ページ

```

## 命名規則

- **スクリーンフォルダ名**: kebab-case（例: `reset-password`）
- **コンポーネント名**: `_` プレフィックス + PascalCase（例: `_FeedCard.tsx`）
- **メイン画面**: 必ず `index.tsx` とする

## 特殊フォルダ・ファイル

- `()` - グループ化フォルダ（URLに影響しない）
- `_` で始まるファイル - ルートから除外されるファイル（コンポーネント用）
- `_layout.tsx` - レイアウトコンポーネント

## コーディングルール

- コンポーネントは関数コンポーネントで実装
- Tamagui UIライブラリを使用
- 認証はSupabaseを使用
- formはreact-hook-forを利用
- バリデーションはZodスキーマを/schemaから利用する
- `interface` の代わりに `type` を使用

# 技術選定・ドキュメント
- UI: [tamagui](https://tamagui.dev/)
- ルーティング: [Expo Router](https://docs.expo.dev/router/navigating-pages/)
- APIクライアント: [trpc＆React Query](https://trpc.io/docs/client/react)
- Auth: [Supabase Auth](https://supabase.com/docs/guides/auth)
- フォーム:[react-hook-form](https://react-hook-form.com/get-started#Quickstart)
- バリデーション:[Zod](https://zenn.dev/fumito0808/articles/29ad3c1b51f8fe)
- [dayjs](https://zenn.dev/akkie1030/articles/javascript-dayjs): 日時操作
