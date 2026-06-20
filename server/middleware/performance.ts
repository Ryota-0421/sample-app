import { t } from '~/lib/trpc/trpc'
import { isDevelopment, isLocal } from '~/util/env'
import { logPerf } from '~/util/log'

// パフォーマンス閾値
const SLOW_API_THRESHOLD = 400 // 400ms以上を遅いAPIとみなす
const VERY_SLOW_API_THRESHOLD = 1000 // 1秒以上を非常に遅いAPIとみなす

// API統計情報の保存
const apiStats = new Map<
  string,
  {
    count: number
    totalTime: number
    maxTime: number
    minTime: number
    errors: number
    dbQueries: {
      total: number
      slowQueries: number
      withoutIndex: number
    }
  }
>()

export const performanceMiddleware = t.middleware(
  async ({ path, next, ctx }) => {
    const startTime = Date.now()

    try {
      const result = await next()
      const duration = Date.now() - startTime

      // 統計情報の更新
      updateStats(path, duration, false)

      // パフォーマンス警告
      if (duration > VERY_SLOW_API_THRESHOLD) {
        logPerf(`API ${path} [VERY SLOW]`, duration)
        // userIdは認証済みの場合のみ存在
        if ('userId' in ctx) {
          console.error(
            `  Context: userId=${
              // biome-ignore lint/suspicious/noExplicitAny: type assertion needed for dynamic property access
              (ctx as any).userId
            }`
          )
        }
      } else if (duration > SLOW_API_THRESHOLD) {
        logPerf(`API ${path} [SLOW]`, duration)
      } else {
        logPerf(`API ${path}`, duration)
      }

      return result
    } catch (error) {
      const duration = Date.now() - startTime
      updateStats(path, duration, true)

      logPerf(`API ${path} [ERROR]`, duration)
      console.error(error)

      throw error
    }
  }
)

function updateStats(path: string, duration: number, isError: boolean) {
  const stats = apiStats.get(path) || {
    count: 0,
    totalTime: 0,
    maxTime: 0,
    minTime: Number.MAX_SAFE_INTEGER,
    errors: 0,
    dbQueries: {
      total: 0,
      slowQueries: 0,
      withoutIndex: 0
    }
  }

  stats.count++
  stats.totalTime += duration
  stats.maxTime = Math.max(stats.maxTime, duration)
  stats.minTime = Math.min(stats.minTime, duration)
  if (isError) stats.errors++

  apiStats.set(path, stats)
}

// データベースクエリ統計を更新するエクスポート関数
export function updateDbStats(
  path: string,
  queryInfo: {
    isSlow: boolean
    usesIndex: boolean
  }
) {
  const stats = apiStats.get(path)
  if (!stats) return

  stats.dbQueries.total++
  if (queryInfo.isSlow) stats.dbQueries.slowQueries++
  if (!queryInfo.usesIndex) stats.dbQueries.withoutIndex++

  apiStats.set(path, stats)
}

// パフォーマンスレポートを定期的に出力
if (isDevelopment || isLocal) {
  setInterval(() => {
    if (apiStats.size === 0) return
    logPerf('\n📊 API Performance Report')
    // 統計をソート（平均時間の降順）
    const sortedStats = Array.from(apiStats.entries()).sort((a, b) => {
      const avgA = a[1].totalTime / a[1].count
      const avgB = b[1].totalTime / b[1].count
      return avgB - avgA
    })

    for (const [path, stats] of sortedStats) {
      const avgTime = Math.round(stats.totalTime / stats.count)
      const errorRate = ((stats.errors / stats.count) * 100).toFixed(1)

      // パフォーマンスインジケーター
      const indicator = stats.errors > 0 ? '❌' : avgTime > 100 ? '⚠️' : '✅'

      // シンプルな1行表示
      logPerf(
        `${indicator} ${path}: Errors: ${stats.errors} (${errorRate}%) ${avgTime}ms Max${stats.maxTime}ms`
      )
    }
  }, 600000) // 10分ごとにレポート出力

  // APIコール数のリセット（開発時の長時間実行対策）
  if (isDevelopment || isLocal) {
    setInterval(() => {
      apiStats.clear()
      logPerf('🔄 API statistics reset')
    }, 3600000) // 1時間ごとにリセット
  }
}
