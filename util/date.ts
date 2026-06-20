/**
 * 日付フォーマット関連のユーティリティ関数
 */

import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'

const JST_REGION = 'Asia/Tokyo'

dayjs.extend(utc)
dayjs.extend(timezone)

/**
 * 現在の日時を取得
 * @returns 現在の日時
 */
export const nowDateTime = (): Date => {
  return dayjs().toDate()
}

/**
 * 現在の日付を取得（時刻は00:00:00）
 * @returns 現在の日付
 */
export const nowDate = (): Date => {
  return normalizeDate(dayjs().tz(JST_REGION))
}

/**
 * 日付を正規化（時刻を00:00:00にリセット）
 * @param srcDate - 正規化する日付
 * @returns 正規化された日付
 */
const normalizeDate = (srcDate: Date | dayjs.Dayjs): Date => {
  return dayjs(srcDate)
    .set('hour', 0)
    .set('minute', 0)
    .set('second', 0)
    .set('millisecond', 0)
    .toDate()
}

/**
 * 日時を文字列形式に変換（YYYY/MM/DD HH:mm:ss）
 * @param data - 変換する日時
 * @returns フォーマットされた文字列
 */
export const toStringDateTime = (data: Date | string): string => {
  return dayjs(data).format('YYYY/MM/DD HH:mm:ss')
}

/**
 * 日付を文字列形式に変換（YYYY/MM/DD）
 * @param data - 変換する日付
 * @returns フォーマットされた文字列
 */
export const toStringDate = (data: Date | string): string => {
  return dayjs(data).format('YYYY/MM/DD')
}

/**
 * UTCをJSTに変換
 * @param data - UTC日時
 * @returns JST日時
 */
export const getUtcToJst = (data: Date | string): Date => {
  return dayjs.utc(data).tz(JST_REGION).toDate()
}

// ========================================
// 新規追加関数（toLocaleDateString代替）
// ========================================

/**
 * 日付を日本語フォーマットで表示（年月日時分）
 * @param date - Date オブジェクトまたは日付文字列
 * @returns フォーマットされた日付文字列
 */
export const formatDateTime = (date?: Date | string | null): string => {
  if (!date) return '-'

  try {
    return dayjs(date).tz(JST_REGION).format('YYYY年M月D日 HH:mm')
  } catch {
    return '-'
  }
}

/**
 * 日付を日本語フォーマットで表示（年月日のみ）
 * @param date - Date オブジェクトまたは日付文字列
 * @returns フォーマットされた日付文字列
 */
export const formatDate = (date?: Date | string | null): string => {
  if (!date) return '-'

  try {
    return dayjs(date).tz(JST_REGION).format('YYYY年M月D日')
  } catch {
    return '-'
  }
}

/**
 * 日付をシンプルな形式で表示（YYYY/MM/DD）
 * @param date - Date オブジェクトまたは日付文字列
 * @returns フォーマットされた日付文字列
 */
export const formatDateSimple = (date?: Date | string | null): string => {
  if (!date) return '-'

  try {
    return dayjs(date).tz(JST_REGION).format('YYYY/MM/DD')
  } catch {
    return '-'
  }
}

/**
 * 相対的な時間表示（◯分前、◯時間前など）
 * @param date - Date オブジェクトまたは日付文字列
 * @returns 相対的な時間表示
 */
export const formatRelativeTime = (date?: Date | string | null): string => {
  if (!date) return '-'

  try {
    const now = dayjs()
    const target = dayjs(date)
    const diff = now.diff(target, 'second')

    const minutes = Math.floor(diff / 60)
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 24)

    if (days > 7) {
      return formatDate(date)
    }
    if (days > 0) {
      return `${days}日前`
    }
    if (hours > 0) {
      return `${hours}時間前`
    }
    if (minutes > 0) {
      return `${minutes}分前`
    }
    return 'たった今'
  } catch {
    return '-'
  }
}

/**
 * ISO 8601形式の日付文字列を返す
 * @param date - Date オブジェクトまたは日付文字列
 * @returns ISO 8601形式の日付文字列
 */
export const formatISO = (date?: Date | string | null): string => {
  if (!date) return ''

  try {
    return dayjs(date).toISOString()
  } catch {
    return ''
  }
}

/**
 * 2つの日付の差分を日数で取得
 * @param date1 - 比較する日付1
 * @param date2 - 比較する日付2
 * @returns 日数の差分
 */
export const getDaysDiff = (
  date1: Date | string,
  date2: Date | string
): number => {
  return dayjs(date1).diff(dayjs(date2), 'day')
}

/**
 * 日付を指定された単位で加算
 * @param date - 基準日付
 * @param value - 加算する値
 * @param unit - 加算する単位
 * @returns 加算後の日付
 */
export const addDate = (
  date: Date | string,
  value: number,
  unit: dayjs.ManipulateType = 'day'
): Date => {
  return dayjs(date).add(value, unit).toDate()
}

/**
 * 日付を指定された単位で減算
 * @param date - 基準日付
 * @param value - 減算する値
 * @param unit - 減算する単位
 * @returns 減算後の日付
 */
export const subtractDate = (
  date: Date | string,
  value: number,
  unit: dayjs.ManipulateType = 'day'
): Date => {
  return dayjs(date).subtract(value, unit).toDate()
}
