---
name: dev-feature-notification
description: アプリ内通知とプッシュ通知（Expo Push Notifications）を実装します。「通知機能を追加したい」「プッシュ通知を実装したい」「アプリ内通知を表示したい」「通知ベルを実装したい」「Expo Push Notificationsの使い方は？」といった通知機能開発に最適です。
---

# 通知機能開発スキル

このスキルは、アプリ内通知（Web）とプッシュ通知（Native/Expo）を、このテンプレートのアーキテクチャに沿って実装します。

## いつ使用するか

- 「通知機能を追加したい」
- 「プッシュ通知を実装したい」
- 「アプリ内通知を表示したい」
- 「通知ベルを実装したい」
- 「Expo Push Notificationsの使い方は？」
- 「未読通知のバッジを表示したい」

## 事前読み込みファイル

- `prisma/schema.prisma`
- `server/router/index.ts`
- `native/app/_layout.tsx`（Native対応の場合）

## サブエージェント体制

| フェーズ | 担当 | 役割 |
|---------|------|------|
| 設計 | planner | 通知種別・配信トリガー設計 |
| 実装 | implementer | 通知API・UI・プッシュ通知実装 |
| 品質チェック | checker | 型チェック・リンター |

---

## アーキテクチャ

```
[トリガー]          → [通知サービス]       → [配信]
 tRPC mutation         通知レコード作成       ├── アプリ内通知（DB保存）
 Webhook               プッシュ通知送信       ├── Expo Push（Native）
 Cron                                        └── Web Push（オプション）
```

### 通知の種類

| 種類 | 配信先 | 実装 |
|------|--------|------|
| アプリ内通知 | Web/Native | DB保存 → ポーリングor Realtime |
| プッシュ通知 | Native | Expo Push Notifications |
| Web Push | Web | Service Worker（オプション） |

---

## リファレンス実装

実装コードは `references/` ディレクトリを参照してください。

| ファイル | 内容 |
|---------|------|
| [`references/web-notification.md`](references/web-notification.md) | Prismaモデル、Schema層、Repository層、Router層、通知ベルコンポーネント |
| [`references/push-notification.md`](references/push-notification.md) | 必要なライブラリ、プッシュ通知サービス、Native側フック、他機能からの通知送信例 |

---

## 実装チェックリスト

### アプリ内通知（Web）
- [ ] Prisma Notificationモデル追加・マイグレーション
- [ ] Schema層実装
- [ ] Repository層実装
- [ ] Router層実装・`index.ts`登録
- [ ] NotificationBellコンポーネント作成
- [ ] ヘッダーに通知ベル配置
- [ ] ポーリング間隔の調整

### プッシュ通知（Native）
- [ ] Prisma PushTokenモデル追加・マイグレーション
- [ ] expo-notifications セットアップ
- [ ] PushToken登録Router追加
- [ ] `server/service/pushNotification.ts` 作成
- [ ] usePushNotificationsフック作成
- [ ] _layout.tsxでフック呼び出し
- [ ] 実機でのプッシュ通知テスト

### 品質チェック
- [ ] 型チェック・リンター通過
- [ ] 通知作成・表示・既読の動作確認
- [ ] プッシュ通知のトークン管理（無効トークン削除）
