import { TransientError } from '~/server/lib/errors'

type MiddlewareParams = {
  operation: string
  model?: string
  args: unknown
  query: (args: unknown) => Promise<unknown>
}

/**
 * 楽観ロック補助Middleware
 *
 * @description
 * updateManyで楽観的ロックを実現します。
 * データ読み取り時の`updatedAt`値を保持し、更新時に一致確認することで、
 * 他のユーザーによる同時更新を検出します。
 *
 * @usage
 * ```typescript
 * // prismaClient.tsのregisterMiddlewares()内で有効化（推奨：常時有効）
 * middlewares.push(optimisticLockMiddleware)
 * ```
 *
 * @concept
 * 楽観的ロック（Optimistic Locking）の仕組み:
 * 1. データ読み取り時に`updatedAt`を記憶
 * 2. 更新時に`__expectedUpdatedAt`として渡す
 * 3. Middlewareが自動的にwhere条件に追加
 * 4. 他ユーザーが先に更新していた場合、0件更新となり競合エラー
 *
 * @example
 * ```typescript
 * // 1. データ読み取り
 * const post = await prisma.post.findFirst({
 *   where: { id: postId }
 * })
 *
 * // 2. ユーザーが編集（この間に他ユーザーも更新する可能性あり）
 * // ...
 *
 * // 3. 更新時に__expectedUpdatedAtを指定
 * try {
 *   await prisma.post.updateMany({
 *     where: { id: postId },
 *     data: {
 *       title: 'Updated Title',
 *       content: 'Updated Content',
 *       __expectedUpdatedAt: post.updatedAt  // 読み取り時の値
 *     }
 *   })
 *   // 成功：他ユーザーの更新なし
 * } catch (error) {
 *   // TransientError: 他ユーザーによる更新を検出
 *   // 「データが他のユーザーによって更新されています。画面を更新して再試行してください」
 * }
 * ```
 *
 * @usecase
 * - 在庫管理: 在庫数の同時更新
 * - 記事編集: 複数ユーザーによる編集
 * - 設定変更: システム設定の競合
 * - 順序変更: 表示順序の同時変更
 *
 * @note
 * - `updateMany`でのみ動作（`update`は非推奨のためサポート外）
 * - `__expectedUpdatedAt`は内部的に削除され、DBには保存されません
 * - 0件更新時に`TransientError`をスロー（フロントで再試行を促す）
 */
export const optimisticLockMiddleware = async ({
  operation,
  model: _model,
  args,
  query
}: MiddlewareParams) => {
  if (operation !== 'updateMany') return query(args)

  const queryArgs = (args ?? {}) as Record<string, unknown>
  const data = queryArgs.data as Record<string, unknown> | undefined

  // __expectedUpdatedAt が指定されている場合
  if (data && '__expectedUpdatedAt' in data) {
    const expectedUpdatedAt = data.__expectedUpdatedAt
    data.__expectedUpdatedAt = undefined

    // where条件にupdatedAtの一致を追加
    const where = queryArgs.where ?? {}
    queryArgs.where = { AND: [where, { updatedAt: expectedUpdatedAt }] }

    const result = (await query(queryArgs)) as { count: number }

    // 0件更新の場合は競合エラー
    if (result.count === 0) {
      throw new TransientError(
        'データが他のユーザーによって更新されています。画面を更新して再試行してください'
      )
    }
    return result
  }

  return query(queryArgs)
}
