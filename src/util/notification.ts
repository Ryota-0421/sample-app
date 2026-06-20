import { notifications } from '@mantine/notifications'

/**
 * 通知ユーティリティ関数
 * アプリケーション全体で使用する汎用的な通知関数
 */

/**
 * 成功通知を表示するユーティリティ関数
 */
export function showSuccessNotification(message: string, title = '成功') {
  notifications.show({
    title,
    message,
    color: 'green'
  })
}

/**
 * エラー通知を表示するユーティリティ関数
 */
export function showErrorNotification(
  message: string,
  title = 'エラー',
  autoClose = 5000
) {
  notifications.show({
    title,
    message,
    color: 'red',
    autoClose
  })
}

/**
 * 警告通知を表示するユーティリティ関数
 */
export function showWarningNotification(message: string, title = '警告') {
  notifications.show({
    title,
    message,
    color: 'yellow'
  })
}

/**
 * 情報通知を表示するユーティリティ関数
 */
export function showInfoNotification(message: string, title = '情報') {
  notifications.show({
    title,
    message,
    color: 'blue'
  })
}

/**
 * ローディング通知を表示するユーティリティ関数
 * IDを返すので、後でupdateやhideできる
 */
export function showLoadingNotification(
  message: string,
  title = '処理中',
  id?: string
) {
  const notificationId = id || `loading-${Date.now()}`
  notifications.show({
    id: notificationId,
    loading: true,
    title,
    message,
    autoClose: false,
    withCloseButton: false
  })
  return notificationId
}

/**
 * 通知を更新するユーティリティ関数
 */
export function updateNotification(
  id: string,
  options: {
    title?: string
    message: string
    color?: string
    loading?: boolean
    autoClose?: number | boolean
  }
) {
  notifications.update({
    id,
    ...options
  })
}

/**
 * 通知を非表示にするユーティリティ関数
 */
export function hideNotification(id: string) {
  notifications.hide(id)
}

/**
 * すべての通知をクリアするユーティリティ関数
 */
export function clearAllNotifications() {
  notifications.cleanQueue()
  notifications.clean()
}
