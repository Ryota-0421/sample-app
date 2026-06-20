# 位置情報アプリ クイックスタートガイド

## 最速でテストする方法（ローカルビルド）

ネイティブモジュール（expo-location）を使用するため、ローカルでプレビルドが必要です。

### 前提条件

- **iOS**: Xcode がインストールされていること
- **CocoaPods**: HomebrewでCocoaPodsがインストールされていること（下記参照）
- **Android**: Android Studio がインストールされていること

### CocoaPodsのインストール（iOS開発に必要）

```bash
# Homebrew経由でインストール（推奨）
brew install cocoapods
```

### 手順

#### 1. Next.jsサーバーを起動

```bash
# プロジェクトルートで
bun dev
```

別のターミナルで以下を実行：

#### 2. iOSの場合

```bash
cd native

# 初回のみ: ネイティブプロジェクトを生成
npx expo prebuild --platform ios

# ビルド＆実行
npx expo run:ios
```

シミュレータが自動的に起動し、アプリがインストールされます。

#### 3. Androidの場合

```bash
cd native

# 初回のみ: ネイティブプロジェクトを生成
npx expo prebuild --platform android

# エミュレータを起動してから実行
npx expo run:android
```

### テスト方法

1. アプリが起動したら「位置情報」タブをタップ
2. 位置情報パーミッションを許可
3. 「現在地を送信」をタップ
4. Next.jsサーバーのコンソールに📍マークとともに位置情報が表示されることを確認

### シミュレータで位置情報を設定

#### iOS シミュレータ
- メニューバー → Features → Location → Custom Location...
- または Features → Location → Apple (デフォルト位置)

#### Android エミュレータ
- エミュレータ右側のツールバー → 「...」（Extended controls）
- Location タブ → 緯度・経度を入力して「SEND」

## トラブルシューティング

### ビルドエラーが発生する場合

```bash
cd native

# node_modulesとビルドキャッシュをクリア
rm -rf node_modules
rm -rf ios android
bun install

# 再度ビルド
npx expo prebuild --platform ios  # または android
npx expo run:ios  # または android
```

### 位置情報が送信されない

1. Next.jsサーバーが起動しているか確認（ターミナルで`bun dev`）
2. コンソールにエラーメッセージがないか確認
3. アプリで位置情報パーミッションが許可されているか確認

### Xcodeが見つからない（iOS）

```bash
# Xcodeのパスを確認
xcode-select -p

# Xcodeをインストール後、コマンドラインツールを設定
sudo xcode-select --switch /Applications/Xcode.app/Contents/Developer
```

### Android Studio / SDK が見つからない

Android Studioをインストールし、以下を設定：
1. Android Studio → Settings → Appearance & Behavior → System Settings → Android SDK
2. SDK Tools タブで「Android SDK Command-line Tools」をインストール
3. 環境変数を設定（`~/.zshrc`または`~/.bash_profile`）:
```bash
export ANDROID_HOME=$HOME/Library/Android/sdk
export PATH=$PATH:$ANDROID_HOME/emulator
export PATH=$PATH:$ANDROID_HOME/platform-tools
```

## 次のステップ

詳細なテスト手順やバックグラウンド送信のテストについては、`LOCATION_TEST_GUIDE.md`を参照してください。
