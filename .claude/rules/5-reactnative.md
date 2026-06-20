---
description: React Native のルール。Expo Router の活用、tamagui UI、パフォーマンス最適化、アクセシビリティ対応を定義。
paths: native/**/*.{jsx,tsx,js,ts}
---

# React Native のルール

## アーキテクチャとナビゲーション

- **Expo Router** を使用したファイルベースのルーティングを採用
- ナビゲーション構造は過度にネストせず、シンプルに保つ
- 画面間のパラメータ受け渡しは型安全に行う
- レイアウトコンポーネント（`_layout.tsx`）を適切に使用
- 404 ページには `+not-found.tsx` を実装

## コンポーネント設計

- コンポーネントは小さく保ち、単一責任の原則に従う
- **tamagui UI コンポーネント**を優先的に使用
- カスタムフックを活用して、ロジックと UI を分離
- **画面専用コンポーネント**: 画面ディレクトリ直下に `_ComponentName.tsx` 形式で配置
  - `_` プレフィックス＋アッパーキャメルケース
  - Expo Router では `_` プレフィックスがないファイルはルートとして認識されるため必須
- **再利用可能なコンポーネント**: `native/components` に配置

## UI コンポーネント (tamagui)

**tamagui の主要コンポーネント例**:
```tsx
import { YStack, XStack, Button, Text, Input } from 'tamagui'

export const ExampleScreen = () => {
  return (
    <YStack flex={1} padding="$4" space="$4">
      <Text fontSize="$6" fontWeight="bold">タイトル</Text>
      <Input placeholder="入力してください" />
      <Button onPress={() => console.log('pressed')}>
        送信
      </Button>
    </YStack>
  )
}
```

**tamagui の主な特徴**:
- 🚀 優れたパフォーマンス（コンパイル時の最適化）
- 🎨 強力なテーマシステム
- 📱 Web と Native 両対応
- 💪 TypeScript フルサポート
- 🎯 レスポンシブデザイン対応

## パフォーマンス最適化

- Hermes エンジンを有効にする
- `React.memo` と `useMemo`/`useCallback` を適切に使用
- 大きなリストには `FlatList` を使用し、`getItemLayout` を実装
- 画像の最適化には Expo Image を使用
- 本番環境では `console.log` ステートメントを削除
- インラインスタイルを避ける

## 状態管理

- **Zustand** を使用してグローバル状態を管理
- **React Query** を使用してサーバー状態を管理
- フォーム状態には **React Hook Form と Zod** を使用
- コンテキスト API を使用する場合は、`useMemo` でラップして最適化

## データフェッチング

- **tRPC クライアント** (`nativeApi`) を使用して型安全な API リクエストを行う
- オフライン対応のために、キャッシュ戦略とエラーハンドリングを適切に実装
- 複数の非同期リクエストは `Promise.all` を使用して並列処理
- エラー状態とローディング状態を適切に処理

## アクセシビリティ

- すべてのインタラクティブ要素に `accessible={true}` と適切な `accessibilityLabel` を設定
- 複雑な UI コンポーネントには `accessibilityHint` を追加
- 色のコントラスト比を適切に保つ
- ネストされたリンクは避ける

## セキュリティ

- 機密情報は Expo SecureStore を使用して保存
- API 通信には HTTPS を使用
- ユーザー入力は常にバリデーションを行う
- 認証トークンの安全な管理と更新の仕組みを実装

## ビルドと配布

- **EAS Build** を使用してビルドプロセスを自動化
- 環境変数は `.env` ファイルで管理
- OTA 更新を活用して、アプリの更新を迅速に配布
- アプリのバージョニングとリリースノートを適切に管理
