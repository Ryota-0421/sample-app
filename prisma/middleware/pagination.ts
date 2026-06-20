import { PAGINATION_CONFIG } from './_config'

type MiddlewareParams = {
  operation: string
  model?: string
  args: unknown
  query: (args: unknown) => Promise<unknown>
}

/**
 * ページング既定化Middleware
 *
 * @description
 * findManyクエリに対して、ページング上限とデフォルト並び順を自動適用します。
 * - 大量データの誤取得を防止
 * - 一貫した並び順を保証
 *
 * @usage
 * ```typescript
 * // prismaClient.tsのregisterMiddlewares()内で有効化（推奨：常時有効）
 * middlewares.push(paginationMiddleware)
 * ```
 *
 * @features
 * 1. **take上限（デフォルト: 200件）**
 *    - 指定なし または 上限超過の場合、自動的に上限値に制限
 *    - メモリ枯渇やタイムアウトを防止
 *
 * 2. **orderBy既定値（デフォルト: createdAt desc）**
 *    - 並び順未指定時に自動適用
 *    - 一貫した取得順序を保証
 *
 * @example
 * ```typescript
 * // 上限なしで実行しても自動的に200件に制限される
 * const users = await prisma.user.findMany()
 * // 実際には { take: 200, orderBy: { createdAt: 'desc' } } が適用される
 *
 * // 明示的に指定した場合はそちらが優先
 * const posts = await prisma.post.findMany({
 *   take: 50,
 *   orderBy: { title: 'asc' }
 * })
 * ```
 *
 * @config
 * 設定値をカスタマイズ:
 * ```typescript
 * // prisma/middleware/_config.ts
 * export const PAGINATION_CONFIG = {
 *   maxTake: 200,  // 変更可能
 *   defaultOrderBy: { createdAt: 'desc' as const }  // 変更可能
 * }
 * ```
 */
export const paginationMiddleware = async ({
  operation,
  model: _model,
  args,
  query
}: MiddlewareParams) => {
  if (operation !== 'findMany') return query(args)
  const queryArgs = (args ?? {}) as Record<string, unknown>

  // orderByが未指定の場合はデフォルト値を設定
  if (!queryArgs.orderBy) {
    queryArgs.orderBy = PAGINATION_CONFIG.defaultOrderBy
  }

  // takeが未指定または上限を超えている場合は制限
  const take = queryArgs.take as number | undefined
  if (!take || take > PAGINATION_CONFIG.maxTake) {
    queryArgs.take = PAGINATION_CONFIG.maxTake
  }

  return query(queryArgs)
}
