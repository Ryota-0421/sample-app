# 日時処理とレスポンシブデザイン

このドキュメントでは、プロジェクトにおける日時処理とレスポンシブデザインの設定について説明します。

**最終更新日**: 2025-12-12

## 目次

- [DATETIME の処理について](#datetimeの処理について)
- [レスポンシブデザインの設定](#レスポンシブデザインの設定)

## DATETIME の処理について

Prisma を使用しているため、DB への日時の保存が UTC となるため、基本的に UTC での登録を行います。

また、正確な日時の反映のため、**JST への変換処理は、フロントエンドで行います**。

### 基本方針

- **バックエンド**: すべての日時を UTC で保存・処理
- **フロントエンド**: dayjs を使用してローカルタイム（JST）に変換して表示

### 実装例

```tsx
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'

// プラグインの読み込み
dayjs.extend(utc)
dayjs.extend(timezone)

// UTC から JST に変換
const displayDate = dayjs(utcDate).tz('Asia/Tokyo').format('YYYY-MM-DD HH:mm:ss')

// 現在時刻を UTC で取得
const now = dayjs().utc().toDate()
```

## レスポンシブデザインの設定

※プロジェクトごとに定義する

### Mantine UI ブレークポイントの使用

このプロジェクトではレスポンシブデザインを実現するために、Mantine UI が提供するデフォルトのブレークポイントを採用します。

SP に適したスタイルは、`xs` ブレークポイント（576px）を基準に設定します。

### Mantine のデフォルトブレークポイント

| ブレークポイント | 幅 | デバイス |
|:--------------|:---|:--------|
| xs | 576px | スマートフォン |
| sm | 768px | タブレット（縦） |
| md | 992px | タブレット（横）・小型ノートPC |
| lg | 1200px | デスクトップ |
| xl | 1408px | 大型デスクトップ |

### 実装例

```tsx
import { Container, Box } from '@mantine/core'

function ResponsiveComponent() {
  return (
    <Box
      sx={(theme) => ({
        // デフォルト（デスクトップ）のスタイル
        padding: theme.spacing.xl,

        // xs（576px以下）のスタイル
        [theme.fn.smallerThan('xs')]: {
          padding: theme.spacing.md,
        },

        // sm（768px以下）のスタイル
        [theme.fn.smallerThan('sm')]: {
          padding: theme.spacing.lg,
        },
      })}
    >
      コンテンツ
    </Box>
  )
}
```

## 関連ドキュメント

- [技術スタック](./tech-stack.md) - 使用している技術
- [アーキテクチャ](./architecture.md) - プロジェクトの構造
