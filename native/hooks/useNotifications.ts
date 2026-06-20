import { useState, useEffect, useRef } from 'react'
import * as Notifications from 'expo-notifications'
import * as NotificationService from '../lib/notification'
import { Platform } from 'react-native'

export type UseNotificationsOptions = {
  autoRegister?: boolean
  onNotificationReceived?: (notification: Notifications.Notification) => void
  onNotificationResponse?: (
    response: Notifications.NotificationResponse
  ) => void
}

export function useNotifications(options: UseNotificationsOptions = {}) {
  const {
    autoRegister = true,
    onNotificationReceived,
    onNotificationResponse
  } = options

  const [expoPushToken, setExpoPushToken] = useState<string | null>(null)
  const [notification, setNotification] =
    useState<Notifications.Notification | null>(null)
  const [isRegistered, setIsRegistered] = useState(false)
  const [permissionStatus, setPermissionStatus] = useState<string | null>(null)
  const [badgeCount, setBadgeCount] = useState(0)

  const notificationListener = useRef<Notifications.Subscription | null>(null)
  const responseListener = useRef<Notifications.Subscription | null>(null)

  // 通知の登録
  const registerForPushNotifications = async () => {
    try {
      const token = await NotificationService.registerForPushNotifications()
      if (token) {
        setExpoPushToken(token)
        setIsRegistered(true)
        console.log('Push token:', token)
      }

      // iOS用のカテゴリ設定
      await NotificationService.setNotificationCategories()

      // 権限状態を更新
      const status = await NotificationService.getPermissionStatus()
      setPermissionStatus(status.status)

      return token
    } catch (error) {
      console.error('Failed to register for push notifications:', error)
      return null
    }
  }

  // ローカル通知を送信
  const sendLocalNotification = async (
    title: string,
    body: string,
    data?: Record<string, unknown>
  ) => {
    return await NotificationService.presentNotificationAsync(title, body, data)
  }

  // 遅延通知をスケジュール
  const scheduleNotification = async (
    title: string,
    body: string,
    seconds: number,
    data?: Record<string, unknown>
  ) => {
    return await NotificationService.scheduleNotificationWithDelay(
      title,
      body,
      seconds,
      data
    )
  }

  // 日時指定通知をスケジュール
  const scheduleNotificationAtDate = async (
    title: string,
    body: string,
    date: Date,
    data?: Record<string, unknown>
  ) => {
    return await NotificationService.scheduleNotificationAtDate(
      title,
      body,
      date,
      data
    )
  }

  // 繰り返し通知をスケジュール
  const scheduleRepeatingNotification = async (
    title: string,
    body: string,
    interval: {
      hour?: number
      minute?: number
      weekday?: number
      repeats: boolean
    },
    data?: Record<string, unknown>
  ) => {
    return await NotificationService.scheduleRepeatingNotification(
      title,
      body,
      interval,
      data
    )
  }

  // 通知をキャンセル
  const cancelNotification = async (notificationId: string) => {
    await NotificationService.cancelNotification(notificationId)
  }

  // すべての通知をキャンセル
  const cancelAllNotifications = async () => {
    await NotificationService.cancelAllNotifications()
  }

  // スケジュール済み通知を取得
  const getScheduledNotifications = async () => {
    return await NotificationService.getScheduledNotifications()
  }

  // バッジ数を更新（iOS）
  const updateBadgeCount = async (count: number) => {
    const success = await NotificationService.setBadgeCount(count)
    if (success) {
      setBadgeCount(count)
    }
    return success
  }

  // バッジ数を取得（iOS）
  const refreshBadgeCount = async () => {
    const count = await NotificationService.getBadgeCount()
    setBadgeCount(count)
    return count
  }

  // 配信済み通知を削除
  const dismissNotification = async (notificationId: string) => {
    await NotificationService.dismissNotification(notificationId)
  }

  // すべての配信済み通知を削除
  const dismissAllNotifications = async () => {
    await NotificationService.dismissAllNotifications()
  }

  // 配信済み通知を取得
  const getPresentedNotifications = async () => {
    return await NotificationService.getPresentedNotifications()
  }

  // 最後の通知レスポンスをチェック
  const checkLastNotificationResponse = async () => {
    const response = await NotificationService.getLastNotificationResponse()
    if (response && onNotificationResponse) {
      onNotificationResponse(response)
    }
    return response
  }

  useEffect(() => {
    // 自動登録が有効な場合
    if (autoRegister) {
      registerForPushNotifications()
    }

    // 通知受信リスナー
    notificationListener.current =
      Notifications.addNotificationReceivedListener((notification) => {
        setNotification(notification)
        if (onNotificationReceived) {
          onNotificationReceived(notification)
        }
        console.log('Notification received:', notification)
      })

    // 通知レスポンスリスナー（ユーザーが通知をタップした時）
    responseListener.current =
      Notifications.addNotificationResponseReceivedListener((response) => {
        if (onNotificationResponse) {
          onNotificationResponse(response)
        }
        console.log('Notification response:', response)

        // 通知のアクションに応じた処理
        const { actionIdentifier } = response
        switch (actionIdentifier) {
          case 'reply':
            // 返信アクション
            console.log('Reply action triggered')
            break
          case 'mark_read':
            // 既読アクション
            console.log('Mark as read action triggered')
            break
          case 'complete':
            // 完了アクション
            console.log('Complete action triggered')
            break
          case 'snooze': {
            // スヌーズアクション
            console.log('Snooze action triggered')
            // 5分後に再通知
            const notificationData = response.notification.request.content
            scheduleNotification(
              notificationData.title || 'リマインダー',
              notificationData.body || '',
              300, // 5分 = 300秒
              notificationData.data
            )
            break
          }
          default:
            // デフォルトアクション（通知をタップしただけ）
            console.log('Default action triggered')
        }
      })

    // 最後の通知レスポンスをチェック（アプリが閉じていた時の通知）
    checkLastNotificationResponse()

    // iOS用のバッジ数を初期化
    if (Platform.OS === 'ios') {
      refreshBadgeCount()
    }

    // クリーンアップ
    return () => {
      if (notificationListener.current) {
        Notifications.removeNotificationSubscription(
          notificationListener.current
        )
      }
      if (responseListener.current) {
        Notifications.removeNotificationSubscription(responseListener.current)
      }
    }
  }, [autoRegister])

  return {
    // 状態
    expoPushToken,
    notification,
    isRegistered,
    permissionStatus,
    badgeCount,

    // メソッド
    registerForPushNotifications,
    sendLocalNotification,
    scheduleNotification,
    scheduleNotificationAtDate,
    scheduleRepeatingNotification,
    cancelNotification,
    cancelAllNotifications,
    getScheduledNotifications,
    updateBadgeCount,
    refreshBadgeCount,
    dismissNotification,
    dismissAllNotifications,
    getPresentedNotifications,
    checkLastNotificationResponse
  }
}
