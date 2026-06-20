---
name: dev-native
description: 要件定義書からReact Native (Expo)のフロントエンドを開発します。「ネイティブアプリを実装したい」「React Nativeページを作りたい」「モバイルアプリを開発したい」といったネイティブアプリ開発に最適です。
---

# React Nativeフロントエンド開発スキル

このスキルは、要件定義書を読んでReact Native (Expo)のフロントエンドを開発します。

## いつ使用するか

- 「ネイティブアプリを実装したい」
- 「React Nativeページを作りたい」
- 「モバイルアプリを開発したい」
- 「Expoアプリの画面を作りたい」

## 事前読み込みファイル

実行前に以下のファイルを読み込んでください：
- `docs/requirement/overview.md`
- `docs/requirement/features.md`
- `docs/requirement/screens.md`
- `prisma/schema.prisma`
- `server/router/index.ts`
- `native/app/` のディレクトリ構造
- `native/package.json`
- `.cursor/rules/react_rules.mdc`
- `.cursor/rules/reactnative_rules.mdc`

## 実行ステップ

### 1. 実装計画
要件定義書を読み込み、タスクを洗い出す

### 2. React Nativeアプリを開発する

**基本構造:**
1. `native/app/(tabs)/xxx/index.tsx` を作成（メイン画面）
2. `native/app/(tabs)/xxx/_ComponentA.tsx` を作成（画面専用コンポーネント：`_`プレフィックス＋アッパーキャメルケース）
3. `native/hooks/xxx.ts` を作成（共通ロジック）

> **Note:** Expo Routerでは `_` プレフィックスがないファイルはルートとして認識されるため、コンポーネントファイルには必ず `_` を付ける

**実装ルール:**
- Expo Routerのファイルベースルーティングを使用
- 認証が必要な場合は`useAuth()`フックで分岐
- データ取得は`nativeApi`を使用（tRPC）
- Tamagui UIコンポーネントを使用

**使用ライブラリ:**
- Tamagui（UIコンポーネント）
- ReactHookForm（フォーム管理）
- Zod（バリデーション）
- Zustand（グローバル状態）
- tRPC（API通信）
- Expo Router（ナビゲーション）
- expo-secure-store（セキュアストレージ）

### 3. 開発サーバーを起動してテスト

### 4. コードレビューして修正する

**レビュー観点:**
- Expo Routerの適切な使用
- コンポーネントの再利用性
- フォームバリデーションは`schema/`のschemaを利用
- レスポンシブデザインはTamaguiで実装
- APIクライアントのクエリの型はrouter層からimport
- プラットフォーム固有の実装の考慮
- パフォーマンス最適化
