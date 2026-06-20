/**
 * ページング設定
 */
export const PAGINATION_CONFIG = {
  /** デフォルトの最大取得件数 */
  maxTake: 200,
  /** デフォルトの並び順 */
  defaultOrderBy: { createdAt: 'desc' as const }
} as const

/**
 * 暗号化対象フィールド（モデル名: フィールド名の配列）
 *
 * ⚠️ 重要: 暗号化フィールドは検索・ソート・ユニーク制約・インデックスと両立しない。
 * AES-GCM は非決定的な暗号化のため、`WHERE encField = ?` の平文比較は絶対にヒットしない。
 *
 * 追加前にチェックすべき項目:
 * 1. そのフィールドは @unique か？ → ユニーク判定が機能しなくなる
 * 2. そのフィールドは where/orderBy で検索・ソートされているか？ → 機能しなくなる
 * 3. 既存データは存在するか？ → 平文→暗号文のバックフィル必要
 * 4. ログイン等のクリティカルフローに使われていないか？
 *
 * 検索が必要な場合は別カラムにハッシュ値（HMAC-SHA256 等）を保存する設計を検討。
 *
 * 例: User: ['phone'] のように追加。User.email は @unique かつログインに使用するため絶対NG。
 */
export const ENCRYPT_FIELDS: Record<string, string[]> = {
  // 暗号化フィールドはデフォルト無効。追加前に上記4項目を必ず確認すること。
}

/**
 * 例外的にJSON許可するモデル（監査ログ等でJSONを使用するモデルなど）
 */
export const ALLOW_JSON_MODELS = new Set(['AuditLog', 'Archive', 'Outbox'])
