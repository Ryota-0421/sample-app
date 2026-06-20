import * as Notifications from 'expo-notifications'
import * as Device from 'expo-device'
import Constants from 'expo-constants'
import { Platform } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'

// 通知の表示設定
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true
  })
})

// 通知トークンのストレージキー
const PUSH_TOKEN_KEY = 'pushToken'

// プッシュトークンを取得
export async function registerForPushNotifications(): Promise<string | null> {
  // デバイスチェック
  if (!Device.isDevice) {
    console.log('Must use physical device for Push Notifications')
    return null
  }

  // 既存の権限状態を確認
  const { status: existingStatus } = await Notifications.getPermissionsAsync()
  let finalStatus = existingStatus

  // 権限がない場合はリクエスト
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync()
    finalStatus = status
  }

  // 権限が拒否された場合
  if (finalStatus !== 'granted') {
    console.log('Failed to get push token for push notification!')
    return null
  }

  // Expo Push Tokenを取得
  try {
    const projectId = Constants.expoConfig?.extra?.eas?.projectId
    if (!projectId) {
      console.error('Project ID not found')
      return null
    }

    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId
    })
    const token = tokenData.data

    // トークンをストレージに保存
    await AsyncStorage.setItem(PUSH_TOKEN_KEY, token)

    // Android固有の通知チャンネル設定
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C'
      })
    }

    return token
  } catch (error) {
    console.error('Error getting push token:', error)
    return null
  }
}

// 保存されたトークンを取得
export async function getSavedToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(PUSH_TOKEN_KEY)
  } catch (error) {
    console.error('Error getting saved token:', error)
    return null
  }
}

// ローカル通知をスケジュール
export async function scheduleLocalNotification(
  title: string,
  body: string,
  data?: Record<string, unknown>,
  trigger?: Notifications.NotificationTriggerInput
): Promise<string> {
  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data,
      sound: true,
      priority: Notifications.AndroidNotificationPriority.HIGH
    },
    trigger: trigger || null
  })

  return id
}

// 即座にローカル通知を表示
export async function presentNotificationAsync(
  title: string,
  body: string,
  data?: Record<string, unknown>
): Promise<string> {
  return await scheduleLocalNotification(title, body, data, null)
}

// 時間指定でローカル通知をスケジュール
export async function scheduleNotificationWithDelay(
  title: string,
  body: string,
  seconds: number,
  data?: Record<string, unknown>
): Promise<string> {
  return await scheduleLocalNotification(title, body, data, {
    seconds,
    type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL
  })
}

// 日時指定でローカル通知をスケジュール
export async function scheduleNotificationAtDate(
  title: string,
  body: string,
  date: Date,
  data?: Record<string, unknown>
): Promise<string> {
  return await scheduleLocalNotification(title, body, data, {
    date,
    type: Notifications.SchedulableTriggerInputTypes.DATE
  })
}

// 繰り返し通知をスケジュール
export async function scheduleRepeatingNotification(
  title: string,
  body: string,
  interval: {
    hour?: number
    minute?: number
    weekday?: number
    repeats: boolean
  },
  data?: Record<string, unknown>
): Promise<string> {
  return await scheduleLocalNotification(title, body, data, {
    ...interval,
    type: Notifications.SchedulableTriggerInputTypes.CALENDAR
  })
}

// 特定の通知をキャンセル
export async function cancelNotification(
  notificationId: string
): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(notificationId)
}

// すべての通知をキャンセル
export async function cancelAllNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync()
}

// スケジュール済みの通知を取得
export async function getScheduledNotifications(): Promise<
  Notifications.NotificationRequest[]
> {
  return await Notifications.getAllScheduledNotificationsAsync()
}

// バッジ数を設定（iOS）
export async function setBadgeCount(count: number): Promise<boolean> {
  if (Platform.OS === 'ios') {
    return await Notifications.setBadgeCountAsync(count)
  }
  return false
}

// バッジ数を取得（iOS）
export async function getBadgeCount(): Promise<number> {
  if (Platform.OS === 'ios') {
    return await Notifications.getBadgeCountAsync()
  }
  return 0
}

// 通知権限の状態を取得
export async function getPermissionStatus(): Promise<Notifications.NotificationPermissionsStatus> {
  return await Notifications.getPermissionsAsync()
}

// 最後に受信した通知を取得
export async function getLastNotificationResponse(): Promise<Notifications.NotificationResponse | null> {
  return await Notifications.getLastNotificationResponseAsync()
}

// 配信済み通知を削除（通知センターから）
export async function dismissNotification(
  notificationId: string
): Promise<void> {
  await Notifications.dismissNotificationAsync(notificationId)
}

// すべての配信済み通知を削除
export async function dismissAllNotifications(): Promise<void> {
  await Notifications.dismissAllNotificationsAsync()
}

// 配信済み通知を取得
export async function getPresentedNotifications(): Promise<
  Notifications.Notification[]
> {
  return await Notifications.getPresentedNotificationsAsync()
}

// 通知カテゴリの設定（iOS）
export async function setNotificationCategories() {
  if (Platform.OS === 'ios') {
    await Notifications.setNotificationCategoryAsync('message', [
      {
        identifier: 'reply',
        buttonTitle: '返信',
        options: {
          opensAppToForeground: false
        },
        textInput: {
          submitButtonTitle: '送信',
          placeholder: 'メッセージを入力...'
        }
      },
      {
        identifier: 'mark_read',
        buttonTitle: '既読にする',
        options: {
          opensAppToForeground: false
        }
      }
    ])

    await Notifications.setNotificationCategoryAsync('reminder', [
      {
        identifier: 'complete',
        buttonTitle: '完了',
        options: {
          opensAppToForeground: false
        }
      },
      {
        identifier: 'snooze',
        buttonTitle: '5分後に再通知',
        options: {
          opensAppToForeground: false
        }
      }
    ])
  }
}
