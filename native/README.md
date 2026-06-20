# 初期設定
```bash
bun run dev # WebAPIを立ち上げておく
cd /native
bun run setup
# まずdevelopmentでビルドしてエミュレータを立ち上げる
bun run build-dev:android
bun run build-dev:ios

# 👆のビルドをもとにローカルでの開発を開始する
bun run start
```

# 開発
エミュレータを立ち上げてから、ios, android, webでの開発を行う
```bash
bun run start 

# 個別に実行する場合
bun run android
bun run ios
bun run web
```

# ビルド
基本的にEAS Buildを使う。

[ビルド結果からインストールする](https://expo.dev/accounts/if-tech/projects/order-taking-system/builds)

```bash
# production（本番環境）
bun run build:android
bun run build:ios

# preview（お客さんテスト用）
bun run build-preview:android
bun run build-preview:ios

# development（開発用）
bun run build-dev:android
bun run build-dev:ios
```

# リリース
## 共通
- ビルドファイルをダウンロードする

## iOS
- Apple Developer Accountを作る
- Xcodeをインストールする
- Apple Developer Programに登録する
- App Store Connectにログインする
- アプリを作成する
- アプリを公開する

## Android
- Google Play Consoleにログインする
- アプリを作成する
- アプリを公開する


# アーキテクチャ
- 型のみは`/native`外でも参照可能
  - 例：prismaの型を使う
  - 例：trpcクライアントの型を使う

## ディレクトリ構成
- `/app`：画面。expo-routerに従う
  https://docs.expo.dev/router/advanced/root-layout/

- `asset`: アイコンなどの画像やフォント
- `/components`：共通コンポーネント
- `/hooks`：カスタムフック
- `/lib`：ライブラリ
- `/const`: 定数

## プロジェクト共通部分
- GitHub Actions
- Biome
- tRPCの型
- Prismaの型

## 環境変数
`util/env.ts`で管理する

local: `.env`
development: `eas.json`
preview: `eas.json`
production: `eas.json`

### 開発時のAPI接続設定

iOSシミュレーターや実機から開発サーバーに接続する場合、`localhost`ではなく開発マシンのIPアドレスを使用する必要があります。

#### 方法1: 環境変数で設定（推奨）

`.env`ファイルまたは`app.config.js`の`extra.EXPO_PUBLIC_ORIGIN`に設定：

```bash
# .env
EXPO_PUBLIC_ORIGIN=http://192.168.1.146:3000
```

または、`app.config.js`で設定：

```javascript
extra: {
  EXPO_PUBLIC_ORIGIN: process.env.EXPO_PUBLIC_ORIGIN || 'http://192.168.1.146:3000',
}
```

#### 方法2: 開発マシンのIPアドレスを確認

```bash
# macOS/Linux
ifconfig | grep "inet " | grep -v 127.0.0.1

# Windows
ipconfig
```

取得したIPアドレス（例: `192.168.1.146`）を使って、`http://192.168.1.146:3000`を設定してください。

#### 注意事項

- iOSシミュレーターの場合、`localhost`が動作する場合もありますが、実機では必ずIPアドレスが必要です
- 開発マシンとデバイスが同じWi-Fiネットワークに接続されている必要があります
- ファイアウォールでポート3000がブロックされていないことを確認してください

# 技術選定・ドキュメント
- UI: [tamagui](https://tamagui.dev/)
- ルーティング: [Expo Router](https://docs.expo.dev/router/navigating-pages/)
- APIクライアント: [trpc＆React Query](https://trpc.io/docs/client/react)
- Auth: [Supabase Auth](https://supabase.com/docs/guides/auth)
- フォーム:[react-hook-form](https://react-hook-form.com/get-started#Quickstart)
- バリデーション:[Zod](https://zenn.dev/fumito0808/articles/29ad3c1b51f8fe)
- [dayjs](https://zenn.dev/akkie1030/articles/javascript-dayjs): 日時操作


## Expo
- [ビルド結果一覧](https://expo.dev/accounts/if-tech/projects/order-taking-system/builds)
- [プッシュ通知](https://docs.expo.dev/push-notifications/sending-notifications/)
- [Project Secret](https://expo.dev/accounts/if-tech/projects/order-taking-system/secrets)
- [プッシュ通知のモニタリング](https://expo.dev/accounts/if-tech/projects/order-taking-system/push-notifications)
