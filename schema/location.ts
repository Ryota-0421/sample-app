import { z } from 'zod'

// 精度レベル
export const locationAccuracySchema = z.enum(['high', 'balanced', 'low'])
export type LocationAccuracy = z.infer<typeof locationAccuracySchema>

// 位置情報作成スキーマ
export const locationCreateSchema = z.object({
  latitude: z
    .number()
    .min(-90, '緯度は-90以上である必要があります')
    .max(90, '緯度は90以下である必要があります'),
  longitude: z
    .number()
    .min(-180, '経度は-180以上である必要があります')
    .max(180, '経度は180以下である必要があります'),
  altitude: z.number().optional(),
  accuracy: z.number().positive('精度は正の数である必要があります').optional(),
  speed: z.number().min(0, '速度は0以上である必要があります').optional(),
  heading: z
    .number()
    .min(0, '方位は0以上である必要があります')
    .max(360, '方位は360以下である必要があります')
    .optional(),
  timestamp: z.coerce.date()
})
export type LocationCreateSchema = z.infer<typeof locationCreateSchema>

// バッチ作成スキーマ（複数位置情報を一度に送信）
export const locationBatchCreateSchema = z.object({
  locations: z
    .array(locationCreateSchema)
    .min(1, '少なくとも1つの位置情報が必要です')
    .max(100, '一度に送信できる位置情報は100件までです')
})
export type LocationBatchCreateSchema = z.infer<
  typeof locationBatchCreateSchema
>

// 位置設定更新スキーマ
export const locationSettingsUpdateSchema = z.object({
  isEnabled: z.boolean().optional(),
  accuracy: locationAccuracySchema.optional(),
  updateInterval: z
    .number()
    .int()
    .min(1000, '更新間隔は1秒以上である必要があります')
    .max(60000, '更新間隔は60秒以下である必要があります')
    .optional(),
  distanceFilter: z
    .number()
    .int()
    .min(1, '距離フィルターは1m以上である必要があります')
    .max(1000, '距離フィルターは1000m以下である必要があります')
    .optional()
})
export type LocationSettingsUpdateSchema = z.infer<
  typeof locationSettingsUpdateSchema
>

// 位置履歴取得スキーマ
export const locationHistorySchema = z.object({
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  limit: z
    .number()
    .int()
    .positive()
    .max(1000, '最大1000件まで取得できます')
    .default(100)
})
export type LocationHistorySchema = z.infer<typeof locationHistorySchema>
