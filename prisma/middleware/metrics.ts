import { isLocal } from '~/util/env'

type MiddlewareParams = {
  operation: string
  model?: string
  args: unknown
  query: (args: unknown) => Promise<unknown>
}

/**
 * メトリクス計測Middleware
 *
 * @description
 * 各クエリの実行時間とモデル/操作を記録し、パフォーマンスモニタリングを実現します。
 * 開発環境では100ms以上のクエリをログ出力します。
 * 本番環境では外部メトリクスサービス（Datadog、CloudWatch等）への送信を実装できます。
 *
 * @usage
 * ```typescript
 * // prismaClient.tsのregisterMiddlewares()内で有効化
 * middlewares.push(metricsMiddleware)
 * ```
 *
 * @example
 * ```typescript
 * // 自動的に以下のようなログが出力される（開発環境）
 * // [Metrics] User.findMany: 150ms args: {"where":{"role":"ADMIN"}}
 * ```
 *
 * @production
 * 本番環境では、metricsClient.timing()等の外部サービスに送信することを推奨:
 * ```typescript
 * metricsClient.timing('prisma.query', duration, {
 *   model,
 *   action: operation,
 *   take: args?.take
 * })
 * ```
 */
export const metricsMiddleware = async ({
  operation,
  model,
  args,
  query
}: MiddlewareParams) => {
  const start = performance.now()

  try {
    const result = await query(args)
    const duration = performance.now() - start

    // 本番環境では外部メトリクスサービス（DatadogやCloudWatch等）に送信
    // ここでは開発環境のみログ出力
    if (isLocal && duration > 100) {
      // 100ms以上かかった場合のみログ
      console.log(
        `[Metrics] ${model}.${operation}: ${Math.round(duration)}ms`,
        args ? `args: ${JSON.stringify(args).substring(0, 100)}` : ''
      )
    }

    // 本番環境での実装例（コメントアウト）
    // metricsClient.timing('prisma.query', duration, {
    //   model,
    //   action: operation,
    //   take: args?.take
    // })

    return result
  } catch (error) {
    const duration = performance.now() - start
    // エラー時もメトリクスを記録
    if (isLocal) {
      console.error(
        `[Metrics Error] ${model}.${operation}: ${Math.round(duration)}ms`,
        error
      )
    }
    throw error
  }
}
