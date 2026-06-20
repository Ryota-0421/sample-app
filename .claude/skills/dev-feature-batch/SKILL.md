---
name: dev-feature-batch
description: Vercel Cronを使ったバッチ処理・定期実行機能を実装します。「バッチ処理を実装したい」「定期実行を追加したい」「Cronジョブを設定したい」「集計処理を定期実行したい」「データクリーンアップを自動化したい」といったバッチ処理開発に最適です。
---

# バッチ処理・定期実行機能開発スキル

このスキルは、Vercel Cronを使ったバッチ処理・定期実行機能を、このテンプレートのアーキテクチャに沿って実装します。

## いつ使用するか

- 「バッチ処理を実装したい」
- 「定期実行を追加したい」
- 「Cronジョブを設定したい」
- 「集計処理を定期実行したい」
- 「データクリーンアップを自動化したい」
- 「定期メール配信を実装したい」

## サブエージェント体制

| フェーズ | 担当 | 役割 |
|---------|------|------|
| 設計 | planner | バッチ仕様・スケジュール設計 |
| 実装 | implementer | Route Handler・バッチロジック実装 |
| 品質チェック | checker | 型チェック・リンター |

---

## アーキテクチャ

```
[Vercel Cron] → [Route Handler] → [バッチサービス] → [Repository] → [DB]
  スケジュール     認証チェック       ビジネスロジック     データ操作
  (vercel.json)    (CRON_SECRET)      ログ記録
```

### Vercel Cron の制限

| プラン | 最大ジョブ数 | 最小間隔 | 最大実行時間 |
|--------|------------|---------|------------|
| Hobby | 2 | 1日1回 | 10秒 |
| Pro | 40 | 1分 | 300秒 |
| Enterprise | 100 | 1分 | 900秒 |

---

## Reference: vercel.json 設定

### `vercel.json`

```json
{
  "crons": [
    {
      "path": "/api/cron/daily-cleanup",
      "schedule": "0 0 * * *"
    },
    {
      "path": "/api/cron/hourly-stats",
      "schedule": "0 * * * *"
    },
    {
      "path": "/api/cron/weekly-report",
      "schedule": "0 9 * * 1"
    }
  ]
}
```

### Cron式チートシート

```
┌───────────── 分 (0-59)
│ ┌───────────── 時 (0-23)
│ │ ┌───────────── 日 (1-31)
│ │ │ ┌───────────── 月 (1-12)
│ │ │ │ ┌───────────── 曜日 (0-6, 0=日)
│ │ │ │ │
* * * * *

毎日0時:      0 0 * * *
毎時:         0 * * * *
毎週月曜9時:   0 9 * * 1
毎月1日0時:    0 0 1 * *
5分ごと:      */5 * * * *
```

---

## Reference: 環境変数

### `util/env.ts` に追加

```typescript
export const CRON_SECRET = process.env.CRON_SECRET ?? ''
```

### `.env` に追加

```
CRON_SECRET=your-random-secret-here
```

---

## Reference: Cron認証ミドルウェア

### `server/lib/cron-auth.ts`

```typescript
import { CRON_SECRET } from '~/util/env'
import { NextRequest, NextResponse } from 'next/server'

export const verifyCronAuth = (req: NextRequest): NextResponse | undefined => {
  const authHeader = req.headers.get('authorization')

  // Vercel Cron は自動的にAuthorizationヘッダーを付与
  if (authHeader !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  return undefined
}
```

---

## Reference: バッチ実行ログ

### Prismaモデル

```prisma
model BatchLog {
  id        String   @id @default(cuid())
  jobName   String
  status    String   // "started", "completed", "failed"
  message   String?
  duration  Int?     // ミリ秒
  startedAt DateTime @default(now())
  endedAt   DateTime?

  @@index([jobName, startedAt])
}
```

### `server/lib/batch-logger.ts`

```typescript
import { prisma } from '~/prisma/prismaClient'

export const batchLogger = {
  async start(jobName: string) {
    const log = await prisma.batchLog.create({
      data: { jobName, status: 'started' },
    })
    const startTime = Date.now()

    return {
      async complete(message?: string) {
        await prisma.batchLog.update({
          where: { id: log.id },
          data: {
            status: 'completed',
            message,
            duration: Date.now() - startTime,
            endedAt: new Date(),
          },
        })
      },
      async fail(error: Error) {
        await prisma.batchLog.update({
          where: { id: log.id },
          data: {
            status: 'failed',
            message: error.message,
            duration: Date.now() - startTime,
            endedAt: new Date(),
          },
        })
      },
    }
  },
}
```

---

## Reference: バッチ処理パターン - データクリーンアップ

### `src/app/api/cron/daily-cleanup/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { verifyCronAuth } from '~/server/lib/cron-auth'
import { batchLogger } from '~/server/lib/batch-logger'
import { prisma } from '~/prisma/prismaClient'

export const runtime = 'nodejs'
export const maxDuration = 300 // Pro plan: 5分

export async function GET(req: NextRequest) {
  const authError = verifyCronAuth(req)
  if (authError) return authError

  const log = await batchLogger.start('daily-cleanup')

  try {
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    // 30日前の通知を削除
    const deletedNotifications = await prisma.notification.deleteMany({
      where: {
        isRead: true,
        createdAt: { lt: thirtyDaysAgo },
      },
    })

    // 期限切れセッションの削除
    const deletedSessions = await prisma.session.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    })

    const message = `Deleted ${deletedNotifications.count} notifications, ${deletedSessions.count} sessions`
    await log.complete(message)

    return NextResponse.json({ success: true, message })
  } catch (error) {
    await log.fail(error as Error)
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    )
  }
}
```

---

## Reference: バッチ処理パターン - 集計処理

### `src/app/api/cron/hourly-stats/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { verifyCronAuth } from '~/server/lib/cron-auth'
import { batchLogger } from '~/server/lib/batch-logger'
import { prisma } from '~/prisma/prismaClient'

export const runtime = 'nodejs'
export const maxDuration = 60

export async function GET(req: NextRequest) {
  const authError = verifyCronAuth(req)
  if (authError) return authError

  const log = await batchLogger.start('hourly-stats')

  try {
    const now = new Date()
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000)

    // 直近1時間の統計を集計
    const [newUsers, newPosts, activeUsers] = await Promise.all([
      prisma.user.count({
        where: { createdAt: { gte: oneHourAgo } },
      }),
      prisma.post.count({
        where: { createdAt: { gte: oneHourAgo } },
      }),
      prisma.user.count({
        where: { lastActiveAt: { gte: oneHourAgo } },
      }),
    ])

    // 統計テーブルに保存
    await prisma.hourlyStats.create({
      data: {
        hour: now,
        newUsers,
        newPosts,
        activeUsers,
      },
    })

    const message = `Stats: ${newUsers} new users, ${newPosts} new posts, ${activeUsers} active`
    await log.complete(message)

    return NextResponse.json({ success: true, message })
  } catch (error) {
    await log.fail(error as Error)
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    )
  }
}
```

---

## Reference: バッチ処理パターン - 週次レポート送信

### `src/app/api/cron/weekly-report/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { verifyCronAuth } from '~/server/lib/cron-auth'
import { batchLogger } from '~/server/lib/batch-logger'
import { sendEmail } from '~/lib/resend'
import { prisma } from '~/prisma/prismaClient'

export const runtime = 'nodejs'
export const maxDuration = 300

export async function GET(req: NextRequest) {
  const authError = verifyCronAuth(req)
  if (authError) return authError

  const log = await batchLogger.start('weekly-report')

  try {
    const oneWeekAgo = new Date()
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7)

    // 週次データ集計
    const [totalUsers, newUsers, totalPosts] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { createdAt: { gte: oneWeekAgo } } }),
      prisma.post.count({ where: { createdAt: { gte: oneWeekAgo } } }),
    ])

    // 管理者にレポートメール送信
    const admins = await prisma.user.findMany({
      where: { role: 'ADMIN' },
      select: { email: true, name: true },
    })

    const body = `総ユーザー数: ${totalUsers}\n新規ユーザー: ${newUsers}\n新規投稿: ${totalPosts}`
    for (const admin of admins) {
      await sendEmail({
        to: admin.email,
        subject: '週次レポート',
        html: `<pre style="white-space:pre-wrap">${body}</pre>`
      })
    }

    const message = `Report sent to ${admins.length} admins`
    await log.complete(message)

    return NextResponse.json({ success: true, message })
  } catch (error) {
    await log.fail(error as Error)
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    )
  }
}
```

---

## Reference: ローカルテスト

```bash
# ローカルでCronエンドポイントをテスト
curl -H "Authorization: Bearer your-random-secret-here" \
  http://localhost:3000/api/cron/daily-cleanup
```

---

## 実装チェックリスト

- [ ] 環境変数設定（CRON_SECRET）
- [ ] `server/lib/cron-auth.ts` 認証ミドルウェア作成
- [ ] Prisma BatchLogモデル追加・マイグレーション（オプション）
- [ ] `server/lib/batch-logger.ts` ログ機能作成（オプション）
- [ ] `vercel.json` にCronスケジュール追加
- [ ] Route Handler作成（`src/app/api/cron/*/route.ts`）
- [ ] バッチロジック実装
- [ ] 型チェック・リンター通過
- [ ] ローカルでのcurlテスト
- [ ] Vercelデプロイ後のCron実行確認
- [ ] エラー時の通知/リトライ戦略確認
