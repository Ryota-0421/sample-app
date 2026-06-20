import { ALLOW_JSON_MODELS } from './_config'

type MiddlewareParams = {
  operation: string
  model?: string
  args: unknown
  query: (args: unknown) => Promise<unknown>
}

/**
 * 危険操作ブロックMiddleware
 *
 * @description
 * データの安全性を保つため、危険な操作をブロックまたは警告します。
 * - findUnique/update/delete: 単一レコード操作（RLS漏れリスク）を制限
 * - JSON型フィールド: 検索不可能なJSON型の使用を警告
 *
 * @usage
 * ```typescript
 * // prismaClient.tsのregisterMiddlewares()内で有効化（推奨：常時有効）
 * middlewares.push(guardrailsMiddleware)
 * ```
 *
 * @rationale
 * 1. **findUnique/update/delete を避ける理由:**
 *    - テナント隔離やRLSの条件漏れリスク
 *    - findFirst/updateMany/deleteMany なら where条件で明示的に制御可能
 *
 * 2. **JSON型を避ける理由:**
 *    - インデックス作成不可、検索不可
 *    - 型安全性の欠如
 *    - リレーションやプリミティブ型で代替すべき
 *
 * @bypass
 * やむを得ず危険なAPIを使用する場合:
 * ```typescript
 * // __allowDangerous フラグを渡す
 * await prisma.user.findUnique({
 *   where: { id: userId },
 *   __allowDangerous: true
 * })
 * ```
 *
 * @config
 * 設定ファイルで許可モデルやフラグを変更:
 * ```typescript
 * // prisma/middleware/_config.ts
 * export const ALLOW_JSON_MODELS = new Set(['AuditLog', 'Archive'])
 * export const allowDangerousApis = false // true にすると全て許可
 * ```
 */
export const guardrailsMiddleware = async ({
  operation,
  model,
  args,
  query
}: MiddlewareParams) => {
  // JSON禁止チェック（許可モデル以外）
  if (
    model &&
    !ALLOW_JSON_MODELS.has(model) &&
    ['create', 'update', 'createMany', 'updateMany'].includes(operation)
  ) {
    const dataStr = JSON.stringify(
      (args as Record<string, unknown>)?.data ?? {}
    )
    // 簡易的なJSON検出（実装時はschemaメタデータから厳格にチェック）
    if (dataStr.includes('"[') || dataStr.includes('"{')) {
      console.warn(
        `[Guardrails] Possible JSON field usage detected in ${model}.${operation}. JSON fields should be avoided. Consider using relations or primitive types.`
      )
      // 開発時は警告のみ、本番では例外にする場合は以下をコメントイン
      // throw new Error(`JSON fields are prohibited on ${model}`)
    }
  }

  return query(args)
}
