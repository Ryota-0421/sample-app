# テストガイド

## 概要

このドキュメントでは、GPS位置追跡機能のテスト方法について説明します。

## 開発環境の準備

### 重要な注意点

- **バックグラウンド位置追跡は Expo Go では動作しません**
- ネイティブビルド（`expo prebuild` + `expo run:ios/android`）が必要です
- 実機テストには開発ビルドが推奨されます

### ビルド準備

```bash
cd native

# ネイティブプロジェクト生成
npx expo prebuild

# iOS用（macOS必須）
npx expo run:ios

# Android用
npx expo run:android
```

## シミュレーター/エミュレーターでのテスト

### iOS シミュレーター

#### 位置のシミュレーション

1. シミュレーターを起動
2. メニューバー > **Features** > **Location**
3. 以下のオプションから選択:
   - **None**: 位置情報なし
   - **Custom Location**: 任意の座標を入力
   - **City Bicycle Ride**: 自転車移動をシミュレート
   - **City Run**: ランニングをシミュレート
   - **Freeway Drive**: 高速道路走行をシミュレート

#### GPXファイルを使用

1. GPXファイルを準備（またはネットから取得）
2. シミュレーターにGPXファイルをドラッグ&ドロップ
3. **Debug** > **Simulate Location** でルートを再生

#### カスタム座標の例

```
東京駅: 緯度 35.681236, 経度 139.767125
渋谷駅: 緯度 35.658034, 経度 139.701636
新宿駅: 緯度 35.689607, 経度 139.700571
```

### Android エミュレーター

#### 位置のシミュレーション

1. エミュレーターを起動
2. サイドバーの **...** (Extended controls) をクリック
3. **Location** タブを選択
4. 座標を入力して **Send** をクリック

#### ルートの再生

1. **Location** タブで **Routes** を選択
2. GPX/KML ファイルをインポート
3. 速度を設定して **Play route** をクリック

#### Google Maps との連携

1. Google Maps アプリを開く
2. 現在地が正しく表示されるか確認
3. 位置を変更してアプリが追従するか確認

## 実機テスト

### iOS 実機

#### 開発ビルドの準備

```bash
# 開発ビルド作成（EAS）
eas build --profile development --platform ios

# または ローカルビルド（Xcode必須）
npx expo run:ios --device
```

#### テスト手順

1. 開発ビルドをインストール
2. 設定 > プライバシー > 位置情報サービス を確認
3. アプリに「常に許可」を設定
4. フォアグラウンド追跡をテスト
5. アプリをバックグラウンドに移動
6. バックグラウンド追跡をテスト（青いステータスバーを確認）
7. サーバーに位置データが保存されているか確認

### Android 実機

#### 開発ビルドの準備

```bash
# 開発ビルド作成（EAS）
eas build --profile development --platform android

# または ローカルビルド
npx expo run:android --device
```

#### テスト手順

1. APKをインストール
2. 設定 > アプリ > 位置情報 を確認
3. 「常に許可」を選択
4. フォアグラウンド追跡をテスト
5. アプリをバックグラウンドに移動
6. 通知バーに追跡中の通知が表示されるか確認
7. バックグラウンド追跡をテスト
8. サーバーに位置データが保存されているか確認

## テストチェックリスト

### 権限テスト

- [ ] 権限リクエストダイアログが表示される
- [ ] 「許可」を選択すると追跡が開始される
- [ ] 「拒否」を選択すると適切なエラーメッセージが表示される
- [ ] 設定アプリへのリンクが機能する
- [ ] 権限変更後にアプリが正しく動作する

### フォアグラウンド追跡テスト

- [ ] 追跡開始ボタンで位置取得が始まる
- [ ] 現在位置が画面に表示される
- [ ] 位置が更新されると画面も更新される
- [ ] 追跡停止ボタンで追跡が停止する
- [ ] 精度設定が反映される

### バックグラウンド追跡テスト

- [ ] バックグラウンド追跡を有効にできる
- [ ] iOS: 青いステータスバーが表示される
- [ ] Android: 通知バーに通知が表示される
- [ ] アプリをバックグラウンドにしても追跡が継続する
- [ ] アプリを再度開くと位置が更新されている
- [ ] バックグラウンド追跡を無効にできる

### サーバー同期テスト

- [ ] 位置データがサーバーに保存される
- [ ] バッチ同期が正しく動作する
- [ ] アプリ復帰時にキューがフラッシュされる
- [ ] ネットワークエラー時の挙動が適切

### 精度設定テスト

- [ ] 高精度: GPS使用、精度が高い
- [ ] バランス: 適度な精度とバッテリー消費
- [ ] 省電力: バッテリー消費が少ない、精度は低い

### バッテリーテスト

- [ ] 長時間のバックグラウンド追跡でバッテリー消費を確認
- [ ] 精度設定によるバッテリー消費の違いを確認
- [ ] Doze モード中の動作を確認（Android）

## デバッグ

### ログの確認

```bash
# iOS
npx expo start --ios
# Metro のログを確認

# Android
adb logcat | grep -E "(LocationService|expo-location)"
```

### データベースの確認

```bash
# Prisma Studio でデータ確認
cd .. && bun run db:studio
```

### よくある問題

#### 位置が更新されない

1. 位置情報サービスが有効か確認
2. 権限が正しく設定されているか確認
3. デバイスのGPSが有効か確認
4. 屋内の場合は屋外に移動

#### バックグラウンドで停止する

**iOS:**
- 「常に許可」が選択されているか確認
- バッテリー最適化設定を確認

**Android:**
- バッテリー最適化の除外リストに追加
- メーカー固有の省電力設定を確認

#### サーバーに保存されない

1. ネットワーク接続を確認
2. API サーバーが起動しているか確認
3. 認証状態を確認
4. コンソールログでエラーを確認

## CI/CD でのテスト

### 自動化テスト

```typescript
// __tests__/location.test.ts
import { renderHook, act } from '@testing-library/react-native'
import { useLocation } from '@/hooks/useLocation'

// モック
jest.mock('expo-location')
jest.mock('expo-task-manager')

describe('useLocation', () => {
  it('should initialize with default values', () => {
    const { result } = renderHook(() => useLocation())

    expect(result.current.isTracking).toBe(false)
    expect(result.current.isBackgroundTracking).toBe(false)
    expect(result.current.currentLocation).toBeNull()
  })
})
```

### E2E テスト

Detox や Maestro を使用した E2E テストも検討してください。

## 参考リンク

- [Expo Location Documentation](https://docs.expo.dev/versions/latest/sdk/location/)
- [Expo Task Manager](https://docs.expo.dev/versions/latest/sdk/task-manager/)
- [iOS Simulator Location Testing](https://developer.apple.com/documentation/xcode/simulating-location-in-the-ios-simulator)
- [Android Emulator Location](https://developer.android.com/studio/run/emulator-console#geo)
