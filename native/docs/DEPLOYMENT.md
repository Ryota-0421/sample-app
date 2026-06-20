# デプロイメントガイド

## 概要

このドキュメントでは、React Native (Expo) アプリのビルドとデプロイ方法について説明します。

## 開発環境

### 前提条件

- Node.js 18以上
- Bun（推奨）または npm/yarn
- Expo CLI
- iOS: Xcode（macOS必須）
- Android: Android Studio

### 環境変数

`.env` ファイルを作成：

```bash
EXPO_PUBLIC_ORIGIN=http://192.168.1.xxx:3000
EXPO_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

## ローカル開発

### Expo Dev Server

```bash
cd native

# 開発サーバー起動（トンネルモード）
bun start

# または
npx expo start --tunnel
```

### iOS シミュレーター

```bash
# iOS シミュレーターで実行
bun run ios

# または
npx expo run:ios
```

### Android エミュレーター

```bash
# Android エミュレーターで実行
bun run android

# または
npx expo run:android
```

## ネイティブビルド

### Prebuild（ネイティブプロジェクト生成）

位置情報機能などネイティブモジュールを使用する場合、Expo Go ではなくネイティブビルドが必要です。

```bash
# iOS用
npx expo prebuild --platform ios

# Android用
npx expo prebuild --platform android

# 両方
npx expo prebuild
```

### ローカルビルド

```bash
# iOS（Xcode必須）
npx expo run:ios

# Android（Android Studio必須）
npx expo run:android
```

## EAS Build（クラウドビルド）

### 初期設定

```bash
# EAS CLIインストール
npm install -g eas-cli

# ログイン
eas login

# プロジェクト設定
eas build:configure
```

### ビルドプロファイル

`eas.json` の設定：

```json
{
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "development-simulator": {
      "developmentClient": true,
      "distribution": "internal",
      "ios": {
        "simulator": true
      }
    },
    "preview": {
      "distribution": "internal"
    },
    "production": {}
  }
}
```

### 開発ビルド

```bash
# iOS シミュレーター用
eas build --profile development-simulator --platform ios

# iOS 実機用
eas build --profile development --platform ios

# Android APK
eas build --profile development --platform android
```

### プレビュービルド

```bash
# 社内テスト用（Ad Hoc / Internal Testing）
eas build --profile preview --platform all
```

### 本番ビルド

```bash
# App Store / Play Store 提出用
eas build --profile production --platform all
```

## ストア提出

### iOS App Store

1. Apple Developer Program に加入（$99/年）
2. App Store Connect でアプリを作成
3. 本番ビルドを実行
4. EAS Submit でアップロード

```bash
eas submit --platform ios
```

**位置情報関連の注意:**
- Privacy Manifest の設定が必要
- 位置情報使用理由の説明が必要
- バックグラウンド位置情報の正当性説明

### Google Play Store

1. Google Play Developer アカウント作成（$25 一回）
2. Play Console でアプリを作成
3. 本番ビルドを実行
4. EAS Submit でアップロード

```bash
eas submit --platform android
```

**位置情報関連の注意:**
- アプリ内での位置情報使用目的の開示が必要
- バックグラウンド位置情報のポリシー準拠が必須
- 位置情報の説明は設定画面ではなくアプリ内で表示

## 環境変数の管理

### EAS での環境変数

```bash
# 環境変数を設定
eas secret:create --name EXPO_PUBLIC_SUPABASE_URL --value "https://xxx.supabase.co"

# 環境変数一覧
eas secret:list
```

### ビルド時の環境変数

`eas.json` で環境変数を指定：

```json
{
  "build": {
    "production": {
      "env": {
        "EXPO_PUBLIC_ORIGIN": "https://your-production-url.com"
      }
    }
  }
}
```

## CI/CD

### GitHub Actions での自動ビルド

`.github/workflows/eas-build.yml`:

```yaml
name: EAS Build

on:
  push:
    branches: [release]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 18
      - uses: expo/expo-github-action@v8
        with:
          eas-version: latest
          token: ${{ secrets.EXPO_TOKEN }}
      - run: cd native && npm install
      - run: cd native && eas build --platform all --non-interactive
```

## トラブルシューティング

### ビルドエラー

**iOS:**
```bash
# Podのクリーンインストール
cd ios && pod install --repo-update && cd ..

# ビルドキャッシュクリア
rm -rf ios/build
```

**Android:**
```bash
# Gradleキャッシュクリア
cd android && ./gradlew clean && cd ..
```

### Prebuildの問題

```bash
# 完全にやり直し
rm -rf ios android
npx expo prebuild --clean
```

### 環境変数が反映されない

1. `.env` ファイルの変数名が `EXPO_PUBLIC_` で始まっているか確認
2. Metro バンドラーを再起動
3. `app.config.js` で正しく参照されているか確認

## 参考リンク

- [Expo Documentation](https://docs.expo.dev/)
- [EAS Build](https://docs.expo.dev/build/introduction/)
- [EAS Submit](https://docs.expo.dev/submit/introduction/)
- [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [Google Play Policy](https://play.google.com/console/about/policies/)
