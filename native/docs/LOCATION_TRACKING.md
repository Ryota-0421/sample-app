# GPS位置追跡機能

## 概要

このドキュメントでは、React Native (Expo) アプリにおけるGPS位置追跡機能の使用方法、設定、トラブルシューティングについて説明します。

## 機能一覧

- **フォアグラウンド追跡**: アプリ使用中のリアルタイム位置取得
- **バックグラウンド追跡**: アプリ非表示時も継続的に追跡
- **サーバー同期**: 位置データをtRPC経由でサーバーに保存
- **位置共有**: 共有コードを使った他ユーザーとの位置共有
- **精度設定**: 高精度/バランス/省電力から選択可能

## セットアップ

### 1. パッケージインストール

```bash
cd native
bunx expo install expo-location expo-task-manager
```

### 2. 権限設定

`app.config.js` に以下の設定が必要です（既に設定済み）:

**iOS:**
```javascript
ios: {
  infoPlist: {
    NSLocationWhenInUseUsageDescription: '...',
    NSLocationAlwaysAndWhenInUseUsageDescription: '...',
    UIBackgroundModes: ['location', 'fetch'],
  }
}
```

**Android:**
```javascript
android: {
  permissions: [
    'ACCESS_COARSE_LOCATION',
    'ACCESS_FINE_LOCATION',
    'ACCESS_BACKGROUND_LOCATION',
    'FOREGROUND_SERVICE',
    'FOREGROUND_SERVICE_LOCATION',
  ]
}
```

### 3. プラグイン設定

```javascript
plugins: [
  [
    'expo-location',
    {
      locationAlwaysAndWhenInUsePermission: '...',
      isIosBackgroundLocationEnabled: true,
      isAndroidBackgroundLocationEnabled: true,
    }
  ]
]
```

## 使用方法

### useLocationフックの基本使用

```typescript
import { useLocation } from '@/hooks/useLocation'

function MyComponent() {
  const {
    currentLocation,      // 現在位置
    isTracking,           // フォアグラウンド追跡中かどうか
    isBackgroundTracking, // バックグラウンド追跡中かどうか
    permissionStatus,     // 権限状態
    isLoading,           // 読み込み中かどうか
    settings,            // ユーザー設定

    // 権限リクエスト
    requestForegroundPermission,
    requestBackgroundPermission,

    // 追跡制御
    getCurrentLocation,
    startForegroundTracking,
    stopForegroundTracking,
    startBackgroundTracking,
    stopBackgroundTracking,
    stopAllTracking,

    // サーバー同期
    syncToServer,
  } = useLocation({
    autoStart: false,       // 自動開始
    syncToServer: true,     // サーバー同期
    syncInterval: 30000,    // 同期間隔（30秒）
  })

  // 位置追跡を開始
  const handleStart = async () => {
    const granted = await requestForegroundPermission()
    if (granted) {
      await startForegroundTracking()
    }
  }

  return (
    <View>
      {currentLocation && (
        <Text>
          緯度: {currentLocation.latitude}
          経度: {currentLocation.longitude}
        </Text>
      )}
      <Button onPress={handleStart}>追跡開始</Button>
    </View>
  )
}
```

### 位置データの型

```typescript
type LocationData = {
  latitude: number      // 緯度
  longitude: number     // 経度
  altitude: number | null    // 高度（メートル）
  accuracy: number | null    // 精度（メートル）
  speed: number | null       // 速度（m/s）
  heading: number | null     // 方位（0-360度）
  timestamp: Date       // 取得時刻
}
```

## バックグラウンド動作

### iOS

- `UIBackgroundModes: ['location']` が必要
- 「常に許可」の権限が必要
- ステータスバーに青いインジケーターが表示される
- バッテリー最適化により更新頻度が制限される場合あり

### Android

- フォアグラウンドサービスとして動作
- 通知バーに追跡中の通知が表示される
- Android 10以降は `ACCESS_BACKGROUND_LOCATION` が必要
- Dozeモード中は更新が遅延する可能性あり

## 精度設定

| 設定 | 精度 | バッテリー消費 | 用途 |
|-----|-----|-------------|-----|
| `high` | 最高精度（GPS + Wi-Fi + 基地局） | 高 | ナビゲーション |
| `balanced` | 中程度（Wi-Fi + 基地局） | 中 | 一般的な追跡 |
| `low` | 低精度（基地局のみ） | 低 | 大まかな位置把握 |

## API エンドポイント

### 位置データ

| エンドポイント | 説明 |
|--------------|------|
| `location.data.save` | 単一の位置データを保存 |
| `location.data.saveBatch` | 複数の位置データを一括保存 |
| `location.data.getLatest` | 最新の位置を取得 |
| `location.data.getHistory` | 位置履歴を取得 |

### 設定

| エンドポイント | 説明 |
|--------------|------|
| `location.settings.get` | 現在の設定を取得 |
| `location.settings.update` | 設定を更新 |

### 位置共有

| エンドポイント | 説明 |
|--------------|------|
| `location.sharing.createSession` | 共有セッション作成 |
| `location.sharing.join` | 共有に参加 |
| `location.sharing.getParticipantsLocations` | 参加者の位置取得 |
| `location.sharing.endSession` | セッション終了 |

## トラブルシューティング

### 位置が更新されない

1. 位置情報サービスが有効か確認
2. アプリの位置情報権限が許可されているか確認
3. デバイスの位置情報設定を確認
4. アプリを完全に終了して再起動

### バックグラウンドで動作しない

**iOS:**
1. 設定 > アプリ > 位置情報 > 「常に」を選択
2. バッテリー最適化が無効か確認

**Android:**
1. 設定 > アプリ > 位置情報 > 「常に許可」を選択
2. バッテリー最適化の除外リストに追加
3. 「自動起動」を許可（一部メーカー）

### 精度が低い

1. GPS が有効か確認
2. 屋外で試す
3. 精度設定を「高」に変更
4. 位置情報モードを「高精度」に設定

### Expo Goで動作しない

- バックグラウンド位置追跡は **Expo Go では動作しません**
- 開発ビルド（`expo prebuild` + `expo run:ios/android`）が必要です

## 注意事項

- バックグラウンド追跡は大量のバッテリーを消費します
- 位置データはサーバーに保存されます
- ユーザーはいつでも追跡を停止できます
- 位置情報の使用には適切なプライバシーポリシーが必要です
