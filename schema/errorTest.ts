import { z } from 'zod'

/**
 * エラーテスト用のスキーマ定義
 * 開発環境でのみ使用
 */

// ドメインエラー用スキーマ
export const domainErrorSchema = z.object({
  seats: z.number().min(0).max(100),
  requestedSeats: z.number().min(1)
})

export type DomainErrorInput = z.infer<typeof domainErrorSchema>
