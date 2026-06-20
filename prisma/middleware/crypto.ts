import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { ENCRYPT_FIELDS } from './_config'

type MiddlewareParams = {
  operation: string
  model?: string
  args: unknown
  query: (args: unknown) => Promise<unknown>
}

// 暗号化キー（32バイト = 256ビット）
// 本番環境では環境変数から取得すること
const DB_ENCRYPTION_KEY =
  process.env.DB_ENCRYPTION_KEY ||
  'dsafiejsaoiuOI(t75ikhIUTFKu84hukhdsjkahH()#)' // デフォルトキー（開発用 / 32バイトUTF-8）

// アルゴリズム
const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 12 // GCMモードでは12バイトが推奨

/**
 * 鍵解釈ヘルパー
 *
 * AES-256-GCM は鍵長 32バイトちょうどを要求する。
 * 環境変数 `DB_ENCRYPTION_KEY` の運用上の表現として以下2形式をサポート:
 *  - 64文字の hex 文字列  → 32バイトの Buffer にデコード（推奨。`.env.example` 準拠）
 *  - 32バイト相当の UTF-8 文字列 → そのまま Buffer 化（旧開発用デフォルト互換）
 * それ以外（長さ不一致など）は早期にエラーで気付かせる。
 */
export const resolveKey = (raw: string): Buffer => {
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, 'hex')
  }
  if (Buffer.byteLength(raw, 'utf8') === 32) {
    return Buffer.from(raw, 'utf8')
  }
  throw new Error(
    'DB_ENCRYPTION_KEY must be 64-char hex string or 32-byte UTF-8 string'
  )
}

const KEY = resolveKey(DB_ENCRYPTION_KEY)

/**
 * AES-256-GCMで暗号化
 * フォーマット: iv:authTag:encryptedData (全てbase64)
 */
const encrypt = (value: string): string => {
  try {
    const iv = randomBytes(IV_LENGTH)
    const cipher = createCipheriv(ALGORITHM, KEY, iv)

    let encrypted = cipher.update(value, 'utf8', 'base64')
    encrypted += cipher.final('base64')

    const authTag = cipher.getAuthTag()

    // iv:authTag:encryptedData の形式で保存
    return `${iv.toString('base64')}:${authTag.toString('base64')}:${encrypted}`
  } catch (error) {
    console.error('Encryption error:', error)
    throw new Error('Failed to encrypt data')
  }
}

/**
 * AES-256-GCMで復号化
 * 復号失敗時は元の値を返す（マイグレーション中の平文混在に対応）
 */
const decrypt = (value: string): string => {
  try {
    // 暗号化されていない場合はスキップ（後方互換性のため）
    const parts = value.split(':')
    if (parts.length !== 3) return value

    const [ivBase64, authTagBase64, encryptedBase64] = parts
    const iv = Buffer.from(ivBase64, 'base64')
    const authTag = Buffer.from(authTagBase64, 'base64')
    const encrypted = Buffer.from(encryptedBase64, 'base64')

    const decipher = createDecipheriv(ALGORITHM, KEY, iv)
    decipher.setAuthTag(authTag)

    let decrypted = decipher.update(encrypted)
    decrypted = Buffer.concat([decrypted, decipher.final()])

    return decrypted.toString('utf8')
  } catch (error) {
    console.error('Decryption error:', error)
    // 復号化失敗時は元の値を返す（マイグレーション対応）
    return value
  }
}

// --- operation 分類 ---
const WRITE_SINGLE_OPS = new Set(['create', 'update'])
const WRITE_UPSERT_OP = 'upsert'
const WRITE_MANY_OPS = new Set(['createMany', 'updateMany'])
const WRITE_MANY_RETURN_OP = 'createManyAndReturn'
const READ_SINGLE_OPS = new Set([
  'findUnique',
  'findUniqueOrThrow',
  'findFirst',
  'findFirstOrThrow'
])
const READ_MANY_OP = 'findMany'
const DELETE_SINGLE_OP = 'delete'
const DELETE_MANY_OP = 'deleteMany'

const ALL_HANDLED_OPS = new Set<string>([
  ...WRITE_SINGLE_OPS,
  WRITE_UPSERT_OP,
  ...WRITE_MANY_OPS,
  WRITE_MANY_RETURN_OP,
  ...READ_SINGLE_OPS,
  READ_MANY_OP,
  DELETE_SINGLE_OP,
  DELETE_MANY_OP
])

/**
 * フィールド暗号化Middleware
 *
 * @description
 * PII（個人識別情報）など機密フィールドを透過的に暗号化/復号化します。
 * AES-256-GCM（認証付き暗号化）を使用し、改ざん検知も可能です。
 *
 * @usage
 * ```typescript
 * // 1. 暗号化キー生成（本番環境では必須）
 * // $ node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
 *
 * // 2. .envファイルに追加
 * // DB_ENCRYPTION_KEY=生成した64文字hex（内部で 32バイトにデコードされる）
 *
 * // 3. 暗号化対象フィールドを設定
 * // prisma/middleware/_config.ts
 * export const ENCRYPT_FIELDS: Record<string, string[]> = {
 *   User: ['phone'],
 *   Customer: ['creditCardLast4']
 * }
 *
 * // 4. prismaClient.tsのregisterMiddlewares()でコメントアウトを解除
 * middlewares.push(cryptoMiddleware)
 * ```
 *
 * @algorithm
 * **AES-256-GCM（Galois/Counter Mode）**
 * - 鍵長: 256ビット（32バイト）
 * - IV長: 12バイト（GCM推奨値）
 * - 認証タグ: 16バイト（改ざん検知）
 * - フォーマット: `iv:authTag:encryptedData`（全てbase64）
 *
 * @features
 * 1. **対応 operation**
 *    - 書込: create / update / upsert / createMany / updateMany / createManyAndReturn
 *    - 読取: findUnique / findUniqueOrThrow / findFirst / findFirstOrThrow / findMany
 *    - 削除: delete / deleteMany
 *    - 対象外（素通し）: count / aggregate / groupBy / executeRaw / queryRaw / findRaw / aggregateRaw
 *
 * 2. **戻り値の自動復号**
 *    - create/update/upsert/delete などの単一行返却 operation の戻り値も復号
 *    - findMany / createManyAndReturn は配列の各要素を復号
 *
 * 3. **where 句の警告**
 *    - 暗号化フィールドを `where` で平文比較すると、AES-GCMの非決定性により
 *      絶対にヒットしないため、検出時に `console.warn` で警告
 *
 * 4. **後方互換性**
 *    - 暗号化されていない既存データも読み取り可能（`iv:authTag:cipher` フォーマット未対応の値は素通り）
 *
 * @limitations
 * - **リレーション先（include / select）の暗号化フィールドは復号されない**
 *   暗号化対象は同一モデルのトップレベルフィールドのみ。
 *   リレーション先まで復号するには再帰処理が必要だが現状未対応。
 * - **検索・ソート・ユニーク制約と両立しない**
 *   AES-GCMは非決定的な暗号化のため、同じ平文でも毎回異なる暗号文になる。
 *   検索が必要な場合は別カラムにハッシュ値（HMAC-SHA256等）を保存する設計を検討。
 *
 * @security
 * - 暗号化キーは環境変数で管理（.envは.gitignoreに追加）
 * - 本番環境では必ず独自のランダムキーを設定
 * - キーローテーション時は再暗号化処理が必要
 */
export const cryptoMiddleware = async ({
  operation,
  model,
  args,
  query
}: MiddlewareParams) => {
  if (!model) return query(args)

  const fields = ENCRYPT_FIELDS[model]
  if (!fields || fields.length === 0) return query(args)

  if (!ALL_HANDLED_OPS.has(operation)) return query(args)

  const queryArgs = (args ?? {}) as Record<string, unknown>

  // --- ヘルパー定義（fields をキャプチャ） ---

  /**
   * オブジェクトの暗号化対象フィールドを暗号化
   * fields に含まれないキー（例: __expectedUpdatedAt）は素通し
   */
  const encryptData = (obj: Record<string, unknown>) => {
    const encrypted = { ...obj }
    for (const field of fields) {
      if (field in encrypted && typeof encrypted[field] === 'string') {
        encrypted[field] = encrypt(encrypted[field] as string)
      }
    }
    return encrypted
  }

  /**
   * 単一行（オブジェクト）の暗号化対象フィールドを復号
   * null/undefined やオブジェクトでない値はそのまま返す
   */
  const decryptRow = (row: unknown): unknown => {
    if (!row || typeof row !== 'object') return row
    if (Array.isArray(row)) return row // 想定外: 配列は decryptRows を使うべき
    const r = row as Record<string, unknown>
    const decrypted = { ...r }
    for (const field of fields) {
      if (field in decrypted && typeof decrypted[field] === 'string') {
        decrypted[field] = decrypt(decrypted[field] as string)
      }
    }
    return decrypted
  }

  /**
   * 配列の各要素を復号
   * 配列でない値はそのまま返す
   */
  const decryptRows = (rows: unknown): unknown => {
    if (!Array.isArray(rows)) return rows
    return rows.map((row) => decryptRow(row))
  }

  /**
   * where句のトップレベルキーに暗号化フィールドが含まれていれば警告
   * AND/OR/NOT の再帰探索は今回スコープ外（実害の8割はトップレベルで拾える）
   */
  const warnIfWhereUsesEncFields = (where: unknown): void => {
    if (!where || typeof where !== 'object') return
    const whereObj = where as Record<string, unknown>
    const hits = fields.filter((f) => f in whereObj)
    if (hits.length > 0) {
      console.warn(
        `[CryptoMiddleware] Encrypted fields used in where clause on ${model}: [${hits.join(', ')}]. ` +
          'AES-GCM is non-deterministic; equality match against plaintext will NEVER hit. ' +
          'Use a separate hash column for searchable encrypted fields.'
      )
    }
  }

  // --- 前処理: args 変換 ---
  if (operation === WRITE_UPSERT_OP) {
    warnIfWhereUsesEncFields(queryArgs.where)
    if (queryArgs.create && typeof queryArgs.create === 'object') {
      queryArgs.create = encryptData(
        queryArgs.create as Record<string, unknown>
      )
    }
    if (queryArgs.update && typeof queryArgs.update === 'object') {
      queryArgs.update = encryptData(
        queryArgs.update as Record<string, unknown>
      )
    }
  } else if (WRITE_SINGLE_OPS.has(operation)) {
    if (operation === 'update') warnIfWhereUsesEncFields(queryArgs.where)
    if (queryArgs.data && typeof queryArgs.data === 'object') {
      queryArgs.data = encryptData(queryArgs.data as Record<string, unknown>)
    }
  } else if (operation === 'createMany' || operation === WRITE_MANY_RETURN_OP) {
    const arr = queryArgs.data as Array<Record<string, unknown>> | undefined
    if (Array.isArray(arr)) queryArgs.data = arr.map(encryptData)
  } else if (operation === 'updateMany') {
    warnIfWhereUsesEncFields(queryArgs.where)
    if (queryArgs.data && typeof queryArgs.data === 'object') {
      queryArgs.data = encryptData(queryArgs.data as Record<string, unknown>)
    }
  } else {
    // 読取系 / delete 系: where 警告のみ
    warnIfWhereUsesEncFields(queryArgs.where)
  }

  // --- クエリ実行 ---
  const result = await query(queryArgs)

  // --- 後処理: 戻り値変換 ---
  if (operation === READ_MANY_OP || operation === WRITE_MANY_RETURN_OP) {
    return decryptRows(result)
  }
  if (
    WRITE_SINGLE_OPS.has(operation) ||
    operation === WRITE_UPSERT_OP ||
    operation === DELETE_SINGLE_OP ||
    READ_SINGLE_OPS.has(operation)
  ) {
    return decryptRow(result)
  }
  // count 系 (createMany / updateMany / deleteMany) は素通し
  return result
}
