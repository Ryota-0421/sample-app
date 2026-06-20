import { isLocal } from './env'

/**
 * シンプルなパフォーマンスログ関数
 * グレーの文字で [ラベル] 処理時間ms を出力する
 * プロダクション環境では出力しない
 */
export function logPerf(label: string, ms?: number, suffix = '') {
  if (!isLocal) return
  console.log(`\x1b[90m[${label}] ${ms ? `${ms}ms` : ''}${suffix}\x1b[0m`)
}

export function logInfo(log: string) {
  if (!isLocal) return
  console.log(`\x1b[90m[${log}]\x1b[0m`)
}
