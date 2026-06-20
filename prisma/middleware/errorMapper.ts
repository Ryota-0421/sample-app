import { handlePrismaError } from '~/server/lib/errors'

type MiddlewareParams = {
  operation: string
  model?: string
  args: unknown
  query: (args: unknown) => Promise<unknown>
}

/**
 * エラー変換Middleware
 *
 * @description
 * Prismaの技術的なエラーコードを、ユーザーフレンドリーな業務エラーに変換します。
 * フロントエンドで適切なエラーメッセージを表示できるようにします。
 *
 * @usage
 * ```typescript
 * // prismaClient.tsのregisterMiddlewares()内で有効化（推奨：常時有効）
 * middlewares.push(errorMapperMiddleware)
 * ```
 *
 * @errorMapping
 * - P2002（ユニーク制約違反） → BusinessError('DUPLICATE', '既に登録されているデータです')
 * - P2025（レコード未存在） → NotFoundError('データ')
 * - P2003（外部キー制約違反） → ValidationError('関連するデータが存在しません')
 * - P2034（トランザクション競合） → TransientError('データの更新で競合が発生しました...')
 * - P2031（クエリタイムアウト） → TransientError('データベース処理がタイムアウトしました...')
 *
 * @example
 * ```typescript
 * try {
 *   await prisma.user.create({
 *     data: { email: 'duplicate@example.com' }
 *   })
 * } catch (error) {
 *   // BusinessError { errorCode: 'DUPLICATE', message: '既に登録されているデータです' }
 *   // フロントエンドで適切にハンドリング可能
 * }
 * ```
 */
export const errorMapperMiddleware = async ({
  operation: _operation,
  model: _model,
  args,
  query
}: MiddlewareParams) => {
  try {
    return await query(args)
  } catch (error) {
    // Prismaエラーを統一されたアプリケーションエラーに変換
    throw handlePrismaError(error)
  }
}
