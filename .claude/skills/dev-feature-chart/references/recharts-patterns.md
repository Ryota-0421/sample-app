# Rechartsパターンリファレンス

## 必要なライブラリ

```bash
# グラフライブラリ
bun add recharts

# 日付範囲ピッカー（オプション）
bun add @mantine/dates
```

---

## Schema層

### `schema/dashboard.ts`

```typescript
import { z } from 'zod'

export const DateRangeSchema = z.object({
  from: z.string(), // ISO date
  to: z.string(),
})

export const DashboardStatsSchema = DateRangeSchema.extend({
  groupBy: z.enum(['day', 'week', 'month']).default('day'),
})

export type DateRangeInput = z.infer<typeof DateRangeSchema>
export type DashboardStatsInput = z.infer<typeof DashboardStatsSchema>

// レスポンス型
export type KpiData = {
  label: string
  value: number
  change?: number // 前期比（%）
  changeLabel?: string
}

export type TimeSeriesPoint = {
  date: string
  value: number
}

export type ChartData = {
  name: string
  value: number
  color?: string
}
```

---

## Repository層 - 集計クエリ

### `server/repository/dashboard.ts`

```typescript
import { prisma } from '~/prisma/prismaClient'
import type { DashboardStatsInput, KpiData, TimeSeriesPoint } from '~/schema/dashboard'

export const dashboardRepository = {
  // KPI - 主要指標
  async getKpis(from: string, to: string): Promise<KpiData[]> {
    const dateFrom = new Date(from)
    const dateTo = new Date(to)
    const periodDays = (dateTo.getTime() - dateFrom.getTime()) / (1000 * 60 * 60 * 24)

    // 前期間
    const prevFrom = new Date(dateFrom.getTime() - periodDays * 24 * 60 * 60 * 1000)

    const [
      totalUsers, newUsers, prevNewUsers,
      totalPosts, newPosts, prevNewPosts,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { createdAt: { gte: dateFrom, lte: dateTo } } }),
      prisma.user.count({ where: { createdAt: { gte: prevFrom, lt: dateFrom } } }),
      prisma.post.count(),
      prisma.post.count({ where: { createdAt: { gte: dateFrom, lte: dateTo } } }),
      prisma.post.count({ where: { createdAt: { gte: prevFrom, lt: dateFrom } } }),
    ])

    const calcChange = (current: number, previous: number) =>
      previous === 0 ? 0 : Math.round(((current - previous) / previous) * 100)

    return [
      { label: '総ユーザー数', value: totalUsers },
      {
        label: '新規ユーザー',
        value: newUsers,
        change: calcChange(newUsers, prevNewUsers),
        changeLabel: '前期比',
      },
      { label: '総投稿数', value: totalPosts },
      {
        label: '新規投稿',
        value: newPosts,
        change: calcChange(newPosts, prevNewPosts),
        changeLabel: '前期比',
      },
    ]
  },

  // 時系列データ
  async getTimeSeries(
    params: DashboardStatsInput
  ): Promise<{ users: TimeSeriesPoint[]; posts: TimeSeriesPoint[] }> {
    const { from, to, groupBy } = params

    const truncFn =
      groupBy === 'day' ? 'day'
      : groupBy === 'week' ? 'week'
      : 'month'

    // Raw SQLで日付でGROUP BY
    const usersByDate = await prisma.$queryRaw<{ date: Date; count: bigint }[]>`
      SELECT DATE_TRUNC(${truncFn}, "createdAt") as date, COUNT(*) as count
      FROM "User"
      WHERE "createdAt" >= ${new Date(from)}
        AND "createdAt" <= ${new Date(to)}
      GROUP BY date
      ORDER BY date
    `

    const postsByDate = await prisma.$queryRaw<{ date: Date; count: bigint }[]>`
      SELECT DATE_TRUNC(${truncFn}, "createdAt") as date, COUNT(*) as count
      FROM "Post"
      WHERE "createdAt" >= ${new Date(from)}
        AND "createdAt" <= ${new Date(to)}
      GROUP BY date
      ORDER BY date
    `

    return {
      users: usersByDate.map((r) => ({
        date: r.date.toISOString().split('T')[0],
        value: Number(r.count),
      })),
      posts: postsByDate.map((r) => ({
        date: r.date.toISOString().split('T')[0],
        value: Number(r.count),
      })),
    }
  },

  // カテゴリ別集計（円グラフ用）
  async getCategoryDistribution(): Promise<{ name: string; value: number }[]> {
    const result = await prisma.post.groupBy({
      by: ['categoryId'],
      _count: { id: true },
    })

    // カテゴリ名を取得
    const categoryIds = result.map((r) => r.categoryId).filter(Boolean) as string[]
    const categories = await prisma.category.findMany({
      where: { id: { in: categoryIds } },
      select: { id: true, name: true },
    })
    const categoryMap = new Map(categories.map((c) => [c.id, c.name]))

    return result.map((r) => ({
      name: r.categoryId ? (categoryMap.get(r.categoryId) ?? '不明') : '未分類',
      value: r._count.id,
    }))
  },
}
```

---

## Router層

### `server/router/dashboard.ts`

```typescript
import { router } from '~/lib/trpc/trpc'
import { adminProcedure } from '../middleware'
import { DateRangeSchema, DashboardStatsSchema } from '~/schema/dashboard'
import { dashboardRepository } from '../repository/dashboard'
import type { inferProcedureOutput } from '@trpc/server'

const adminRouter = router({
  kpis: adminProcedure
    .input(DateRangeSchema)
    .query(async ({ input }) => {
      return dashboardRepository.getKpis(input.from, input.to)
    }),

  timeSeries: adminProcedure
    .input(DashboardStatsSchema)
    .query(async ({ input }) => {
      return dashboardRepository.getTimeSeries(input)
    }),

  categoryDistribution: adminProcedure.query(async () => {
    return dashboardRepository.getCategoryDistribution()
  }),
})

export const dashboardRouter = router({ admin: adminRouter })

export type DashboardKpisOutput = inferProcedureOutput<typeof dashboardRouter.admin.kpis>
```

---

## フロントエンド - KPIカード

### `src/app/admin/dashboard/KpiCard.tsx`

```tsx
'use client'

import { Paper, Text, Group, Badge } from '@mantine/core'
import { IconArrowUpRight, IconArrowDownRight } from '@tabler/icons-react'
import type { KpiData } from '~/schema/dashboard'

export const KpiCard = ({ label, value, change, changeLabel }: KpiData) => (
  <Paper p="md" radius="md" withBorder>
    <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
      {label}
    </Text>
    <Group justify="space-between" mt="xs">
      <Text size="xl" fw={700}>
        {value.toLocaleString()}
      </Text>
      {change !== undefined && (
        <Badge
          variant="light"
          color={change >= 0 ? 'teal' : 'red'}
          leftSection={
            change >= 0 ? (
              <IconArrowUpRight size={14} />
            ) : (
              <IconArrowDownRight size={14} />
            )
          }
        >
          {change >= 0 ? '+' : ''}{change}%
        </Badge>
      )}
    </Group>
    {changeLabel && (
      <Text size="xs" c="dimmed" mt={4}>{changeLabel}</Text>
    )}
  </Paper>
)
```

---

## フロントエンド - 折れ線グラフ

### `src/app/admin/dashboard/TimeSeriesChart.tsx`

```tsx
'use client'

import { Paper, Text } from '@mantine/core'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import type { TimeSeriesPoint } from '~/schema/dashboard'

type TimeSeriesChartProps = {
  title: string
  data: { users: TimeSeriesPoint[]; posts: TimeSeriesPoint[] }
}

export const TimeSeriesChart = ({ title, data }: TimeSeriesChartProps) => {
  // 日付でマージ
  const mergedData = data.users.map((u) => {
    const post = data.posts.find((p) => p.date === u.date)
    return {
      date: u.date,
      users: u.value,
      posts: post?.value ?? 0,
    }
  })

  return (
    <Paper p="md" radius="md" withBorder>
      <Text fw={600} mb="md">{title}</Text>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={mergedData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="date" fontSize={12} />
          <YAxis fontSize={12} />
          <Tooltip />
          <Legend />
          <Line
            type="monotone"
            dataKey="users"
            name="ユーザー"
            stroke="#228be6"
            strokeWidth={2}
          />
          <Line
            type="monotone"
            dataKey="posts"
            name="投稿"
            stroke="#40c057"
            strokeWidth={2}
          />
        </LineChart>
      </ResponsiveContainer>
    </Paper>
  )
}
```

---

## フロントエンド - 円グラフ

### `src/app/admin/dashboard/PieChartCard.tsx`

```tsx
'use client'

import { Paper, Text } from '@mantine/core'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts'

const COLORS = ['#228be6', '#40c057', '#fab005', '#fa5252', '#7950f2', '#20c997']

type PieChartCardProps = {
  title: string
  data: { name: string; value: number }[]
}

export const PieChartCard = ({ title, data }: PieChartCardProps) => (
  <Paper p="md" radius="md" withBorder>
    <Text fw={600} mb="md">{title}</Text>
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          outerRadius={100}
          label={({ name, percent }) =>
            `${name} (${(percent * 100).toFixed(0)}%)`
          }
        >
          {data.map((_, i) => (
            <Cell key={i} fill={COLORS[i % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  </Paper>
)
```

---

## フロントエンド - ダッシュボードページ

### `src/app/admin/dashboard/DashboardPage.tsx`

```tsx
'use client'

import { useState, useMemo } from 'react'
import { SimpleGrid, Stack, Group, Select } from '@mantine/core'
import { DatePickerInput } from '@mantine/dates'
import { clientApi } from '~/lib/trpc/client-api'
import dayjs from 'dayjs'
import { KpiCard } from './KpiCard'
import { TimeSeriesChart } from './TimeSeriesChart'
import { PieChartCard } from './PieChartCard'

const PERIOD_OPTIONS = [
  { value: '7', label: '過去7日間' },
  { value: '30', label: '過去30日間' },
  { value: '90', label: '過去90日間' },
] as const

export const DashboardPage = () => {
  const [period, setPeriod] = useState('30')

  const dateRange = useMemo(() => ({
    from: dayjs().subtract(Number(period), 'day').toISOString(),
    to: dayjs().toISOString(),
  }), [period])

  const { data: kpis } = clientApi.dashboard.admin.kpis.useQuery(dateRange)
  const { data: timeSeries } = clientApi.dashboard.admin.timeSeries.useQuery({
    ...dateRange,
    groupBy: Number(period) <= 30 ? 'day' : 'week',
  })
  const { data: categoryDist } =
    clientApi.dashboard.admin.categoryDistribution.useQuery()

  return (
    <Stack>
      {/* 期間選択 */}
      <Group justify="flex-end">
        <Select
          w={200}
          data={PERIOD_OPTIONS}
          value={period}
          onChange={(v) => setPeriod(v ?? '30')}
        />
      </Group>

      {/* KPIカード */}
      {kpis && (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }}>
          {kpis.map((kpi) => (
            <KpiCard key={kpi.label} {...kpi} />
          ))}
        </SimpleGrid>
      )}

      {/* グラフ */}
      <SimpleGrid cols={{ base: 1, lg: 2 }}>
        {timeSeries && (
          <TimeSeriesChart title="推移" data={timeSeries} />
        )}
        {categoryDist && (
          <PieChartCard title="カテゴリ分布" data={categoryDist} />
        )}
      </SimpleGrid>
    </Stack>
  )
}
```

---

## その他のグラフ種類

```tsx
// 棒グラフ
import { BarChart, Bar } from 'recharts'
<BarChart data={data}>
  <Bar dataKey="value" fill="#228be6" />
</BarChart>

// エリアチャート
import { AreaChart, Area } from 'recharts'
<AreaChart data={data}>
  <Area type="monotone" dataKey="value" fill="#228be6" fillOpacity={0.3} />
</AreaChart>

// 棒グラフ（横）
<BarChart data={data} layout="vertical">
  <XAxis type="number" />
  <YAxis type="category" dataKey="name" />
  <Bar dataKey="value" fill="#228be6" />
</BarChart>
```
