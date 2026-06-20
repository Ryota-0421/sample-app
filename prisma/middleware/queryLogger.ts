import type { Prisma, PrismaClient } from '@prisma/client'
import { isLocal } from '~/util/env'
import { logPerf } from '~/util/log'
import { queryStats } from './queryPerformance'

const ENABLE_EXPLAIN_ANALYSIS = true // EXPLAIN分析を有効化

// EXPLAINの結果の型定義
type ExplainResult = {
  'QUERY PLAN': Array<{ Plan: ExplainPlan }>
}

type ExplainPlan = {
  'Node Type': string
  'Index Name'?: string
  'Index Cond'?: string
  'Relation Name'?: string
  'Plan Rows': number
  'Actual Rows': number
  'Actual Total Time': number
  Plans?: ExplainPlan[]
}

// インデックス使用状況を分析する関数
async function analyzeQueryPlan(
  basePrisma: PrismaClient,
  query: string,
  params?: string
) {
  if (!ENABLE_EXPLAIN_ANALYSIS || !isLocal) return

  try {
    // クエリがSELECT文でない場合はスキップ
    if (!query.trim().toUpperCase().startsWith('SELECT')) return

    // Prismaのクエリイベントから受け取るクエリにはプレースホルダーが含まれている
    // パラメータをバインドして実行可能なSQLに変換
    let boundQuery = query
    if (params) {
      try {
        const paramArray = JSON.parse(params)
        if (Array.isArray(paramArray)) {
          paramArray.forEach((param, index) => {
            const placeholder = `$${index + 1}`
            // 文字列の場合はエスケープして置換
            const value =
              typeof param === 'string'
                ? `'${param.replace(/'/g, "''")}'`
                : param === null
                  ? 'NULL'
                  : String(param)
            boundQuery = boundQuery.replace(placeholder, value)
          })
        }
      } catch (parseError) {
        // パラメータのパースに失敗した場合
        console.error('Failed to parse params:', parseError)
        return
      }
    }

    // EXPLAIN ANALYZEを実行
    const explainQuery = `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${boundQuery}`
    const result =
      await basePrisma.$queryRawUnsafe<ExplainResult[]>(explainQuery)

    if (result?.[0]?.['QUERY PLAN']) {
      const plan = result[0]['QUERY PLAN'][0]?.Plan
      if (plan) {
        const indexInfo = extractIndexInfo(plan)
        return indexInfo
      }
    }
  } catch (error) {
    // EXPLAIN分析が失敗してもクエリ実行には影響させない
    // エラーメッセージは開発環境でのみデバッグ用に出力
    if (isLocal) {
      console.error('❌ EXPLAIN ANALYZE failed:', error)
      console.error('Query:', query.substring(0, 200))
    }
    return
  }
  return
}

// EXPLAINの結果からインデックス情報を抽出
function extractIndexInfo(plan: ExplainPlan): {
  usesIndex: boolean
  indexNames: string[]
  scanType: string
  estimatedRows: number
  actualRows: number
  executionTime: number
} {
  const indexNames: string[] = []
  let usesIndex = false
  const scanType = plan['Node Type'] || 'Unknown'

  // インデックススキャンの検出（より包括的に）
  if (
    scanType.includes('Index') || // Index Scan, Index Only Scan
    scanType === 'Bitmap Index Scan' || // ビットマップインデックススキャン
    scanType === 'Index Scan Backward' || // 逆順インデックススキャン
    (scanType === 'Result' && plan['Actual Rows'] === 1) // 単一行の結果（通常PKアクセス）
  ) {
    usesIndex = true
    if (plan['Index Name']) {
      indexNames.push(plan['Index Name'])
    }
  }

  // 明らかにインデックスを使用していないスキャンタイプ
  if (
    scanType === 'Seq Scan' || // シーケンシャルスキャン
    scanType === 'Function Scan' // 関数スキャン
  ) {
    usesIndex = false
  }

  // Index Condの存在もインデックス使用の証拠
  if (plan['Index Cond']) {
    usesIndex = true
  }

  // 子ノードも再帰的に確認
  if (plan.Plans) {
    for (const childPlan of plan.Plans) {
      const childInfo = extractIndexInfo(childPlan)
      indexNames.push(...childInfo.indexNames)
      if (childInfo.usesIndex) usesIndex = true
    }
  }

  return {
    usesIndex,
    indexNames: [...new Set(indexNames)], // 重複を除去
    scanType,
    estimatedRows: plan['Plan Rows'] || 0,
    actualRows: plan['Actual Rows'] || 0,
    executionTime: plan['Actual Total Time'] || 0
  }
}

export function setupQueryLogger(basePrisma: PrismaClient) {
  if (!isLocal) return

  // 詳細なクエリログ
  basePrisma.$on('query' as never, async (e: Prisma.QueryEvent) => {
    // クエリから操作とモデル名を推測
    let queryName = ''
    let indexIndicator = ''

    const modelMatch = e.query.match(/FROM\s+"public"\.?"(\w+)"/i)
    if (modelMatch) {
      const model = modelMatch[1]
      let operation = 'query'

      // 操作タイプを推測
      if (e.query.includes('INSERT INTO')) {
        operation = 'create'
      } else if (e.query.includes('UPDATE')) {
        operation = 'update'
      } else if (e.query.includes('DELETE')) {
        operation = 'delete'
      } else if (e.query.includes('COUNT(')) {
        operation = 'count'
      } else if (e.query.includes('LIMIT 1')) {
        operation = 'findUnique'
      } else if (e.query.includes('LIMIT')) {
        operation = 'findMany'
      } else {
        operation = 'findMany'
      }

      queryName = ` [${model}.${operation}]`

      // インデックス使用状況を分析（SELECT文のみ）
      if (
        ENABLE_EXPLAIN_ANALYSIS &&
        e.query.trim().toUpperCase().startsWith('SELECT')
      ) {
        const indexInfo = await analyzeQueryPlan(basePrisma, e.query, e.params)
        // 統計情報にインデックス使用状況を記録
        if (indexInfo) {
          indexIndicator = ` Index:${indexInfo.usesIndex ? '◯' : '-'}`
          const key = `${model}.${operation}`
          const stats = queryStats.get(key)

          if (stats) {
            // インデックス使用状況を更新
            if (indexInfo.usesIndex) {
              stats.indexUsage.withIndex++
            } else {
              stats.indexUsage.withoutIndex++
            }

            // スキャンタイプの統計を更新
            const scanTypeCount =
              stats.indexUsage.scanTypes.get(indexInfo.scanType) || 0
            stats.indexUsage.scanTypes.set(
              indexInfo.scanType,
              scanTypeCount + 1
            )

            queryStats.set(key, stats)
          }
        }
      }
    }
    // メインのログ出力（クエリ名とインデックス情報付き）
    if (e.duration && queryName && indexIndicator) {
      logPerf(`Query ${queryName}`, e.duration, indexIndicator)
    }
  })
}
