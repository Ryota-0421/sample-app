import type { PrismaClient } from '@prisma/client'
import { isLocal } from '~/util/env'
import { logInfo } from '~/util/log'
import { queryStats } from './queryPerformance'

const IS_INDEX_LOG = false

// DB接続数を取得する関数
async function getConnectionStats(basePrisma: PrismaClient) {
  try {
    const result = await basePrisma.$queryRaw<
      Array<{
        active: bigint
        idle: bigint
        total: bigint
        max_connections: bigint
      }>
    >`
      SELECT
        COUNT(*) FILTER (WHERE state = 'active') as active,
        COUNT(*) FILTER (WHERE state = 'idle') as idle,
        COUNT(*) as total,
        (SELECT setting::bigint FROM pg_settings WHERE name = 'max_connections') as max_connections
      FROM pg_stat_activity
      WHERE datname = current_database()
    `

    if (result?.[0]) {
      const stats = result[0]
      return {
        active: Number(stats.active),
        idle: Number(stats.idle),
        total: Number(stats.total),
        maxConnections: Number(stats.max_connections),
        usage: Math.round(
          (Number(stats.total) / Number(stats.max_connections)) * 100
        )
      }
    }
  } catch (error) {
    console.error('Failed to get connection stats:', error)
  }
  return null
}

export function setupStatsReporting(basePrisma: PrismaClient) {
  if (!isLocal) return

  // 統計情報を定期的に出力
  setInterval(async () => {
    // DB接続数の出力
    const connectionStats = await getConnectionStats(basePrisma)
    if (connectionStats) {
      logInfo('\n🔌 Database Connection Status:')
      logInfo(
        `  Active: ${connectionStats.active} | Idle: ${connectionStats.idle} | Total: ${connectionStats.total}/${connectionStats.maxConnections} (${connectionStats.usage}%)`
      )

      // 接続数が多い場合の警告
      if (connectionStats.usage > 80) {
        console.warn(
          '  🔴 WARNING: High connection usage! Consider connection pooling or closing unused connections.'
        )
      } else if (connectionStats.usage > 60) {
        console.warn('  🟡 CAUTION: Connection usage is above 60%')
      }
    }

    // クエリパフォーマンス統計
    if (queryStats.size > 0) {
      console.log('\n📈 Query Performance Statistics:')
      queryStats.forEach((stats, key) => {
        const avgTime = Math.round(stats.totalTime / stats.count)
        // インデックス使用状況を示すインジケーター
        const indexIndicator =
          stats.indexUsage.withIndex > 0 && stats.indexUsage.withoutIndex === 0
            ? '✅'
            : stats.indexUsage.withIndex === 0 &&
                stats.indexUsage.withoutIndex > 0
              ? '❌'
              : stats.indexUsage.withIndex > stats.indexUsage.withoutIndex
                ? '⚠️'
                : '❌'
        console.log(
          `${key}:${avgTime}ms Max${stats.maxTime}ms Index:${indexIndicator}`
        )

        // インデックス使用状況の詳細統計
        if (
          (IS_INDEX_LOG && stats.indexUsage.withIndex > 0) ||
          stats.indexUsage.withoutIndex > 0
        ) {
          const indexPercentage = Math.round(
            (stats.indexUsage.withIndex /
              (stats.indexUsage.withIndex + stats.indexUsage.withoutIndex)) *
              100
          )
          console.log(
            `    - Index Usage: ${indexPercentage}% (${stats.indexUsage.withIndex}/${stats.indexUsage.withIndex + stats.indexUsage.withoutIndex})`
          )
          if (stats.indexUsage.scanTypes.size > 0) {
            console.log('    - Scan Types:')
            stats.indexUsage.scanTypes.forEach((count, scanType) => {
              console.log(`        ${scanType}: ${count}`)
            })
          }
          // インデックス使用率が低い場合の警告
          if (indexPercentage < 50 && stats.count > 10) {
            console.warn(
              '    ⚠️  WARNING: Low index usage rate! Consider optimizing queries.'
            )
          }
        }
      })
      console.log('')
    }
  }, 600000) // 10分ごとに統計を出力
}
