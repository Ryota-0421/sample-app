import * as Location from 'expo-location'
import * as TaskManager from 'expo-task-manager'
import AsyncStorage from '@react-native-async-storage/async-storage'

// バックグラウンドタスク名
export const LOCATION_TASK_NAME = 'background-location-task'

// ストレージキー
const LOCATION_ENABLED_KEY = 'locationTrackingEnabled'
const LOCATION_QUEUE_KEY = 'locationQueue'

// 精度設定のマッピング
export const ACCURACY_MAP = {
  high: Location.Accuracy.BestForNavigation,
  balanced: Location.Accuracy.Balanced,
  low: Location.Accuracy.Low
} as const

export type AccuracyLevel = keyof typeof ACCURACY_MAP

// 位置情報の型
export type LocationData = {
  latitude: number
  longitude: number
  altitude: number | null
  accuracy: number | null
  speed: number | null
  heading: number | null
  timestamp: Date
}

// フォアグラウンド権限をリクエスト
export async function requestForegroundPermission(): Promise<boolean> {
  const { status } = await Location.requestForegroundPermissionsAsync()
  return status === 'granted'
}

// バックグラウンド権限をリクエスト
export async function requestBackgroundPermission(): Promise<boolean> {
  const { status: foregroundStatus } =
    await Location.requestForegroundPermissionsAsync()

  if (foregroundStatus !== 'granted') {
    return false
  }

  const { status: backgroundStatus } =
    await Location.requestBackgroundPermissionsAsync()

  return backgroundStatus === 'granted'
}

// 権限状態を取得
export async function getPermissionStatus() {
  const foreground = await Location.getForegroundPermissionsAsync()
  const background = await Location.getBackgroundPermissionsAsync()

  return {
    foreground: foreground.status,
    background: background.status,
    canAskAgain: {
      foreground: foreground.canAskAgain,
      background: background.canAskAgain
    }
  }
}

// 現在位置を取得（フォアグラウンド）
export async function getCurrentLocation(
  accuracy: AccuracyLevel = 'balanced'
): Promise<LocationData | null> {
  try {
    // 位置情報サービスが有効か確認
    const servicesEnabled = await Location.hasServicesEnabledAsync()
    if (!servicesEnabled) {
      console.warn('Location services are disabled')
      return null
    }

    // 権限確認
    const permStatus = await getPermissionStatus()
    if (permStatus.foreground !== 'granted') {
      console.warn('Foreground location permission not granted')
      return null
    }

    console.log('Getting current location with accuracy:', accuracy)

    let location: Location.LocationObject | null = null

    // 方法1: getLastKnownPositionAsyncを試す
    try {
      location = await Location.getLastKnownPositionAsync()
      if (location) {
        console.log('Got last known position:', location.coords)
      }
    } catch (e) {
      console.log('getLastKnownPositionAsync failed:', e)
    }

    // 方法2: getCurrentPositionAsyncを低精度で試す
    if (!location) {
      try {
        console.log('Trying getCurrentPositionAsync with low accuracy...')
        location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Low
        })
      } catch (e) {
        console.log('getCurrentPositionAsync (low) failed:', e)
      }
    }

    // 方法3: watchPositionAsyncで一度だけ取得
    if (!location) {
      console.log('Trying watchPositionAsync...')
      location = await new Promise<Location.LocationObject | null>(
        (resolve) => {
          const timeoutId = setTimeout(() => {
            console.log('watchPositionAsync timeout')
            resolve(null)
          }, 10000)

          Location.watchPositionAsync(
            {
              accuracy: Location.Accuracy.Low,
              timeInterval: 1000,
              distanceInterval: 0
            },
            (loc) => {
              clearTimeout(timeoutId)
              resolve(loc)
            }
          ).then((subscription) => {
            // 10秒後にサブスクリプションを解除
            setTimeout(() => {
              subscription.remove()
            }, 10000)
          })
        }
      )
    }

    if (!location) {
      console.warn('Could not get location with any method')
      return null
    }

    console.log('Location received:', location.coords)

    return {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      altitude: location.coords.altitude,
      accuracy: location.coords.accuracy,
      speed: location.coords.speed,
      heading: location.coords.heading,
      timestamp: new Date(location.timestamp)
    }
  } catch (error) {
    console.error('Failed to get current location:', error)
    return null
  }
}

// フォアグラウンド位置追跡を開始
export async function startForegroundTracking(
  callback: (location: LocationData) => void,
  options: {
    accuracy?: AccuracyLevel
    timeInterval?: number
    distanceInterval?: number
  } = {}
): Promise<Location.LocationSubscription | null> {
  const {
    accuracy = 'balanced',
    timeInterval = 5000,
    distanceInterval = 10
  } = options

  try {
    const subscription = await Location.watchPositionAsync(
      {
        accuracy: ACCURACY_MAP[accuracy],
        timeInterval,
        distanceInterval
      },
      (location) => {
        callback({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          altitude: location.coords.altitude,
          accuracy: location.coords.accuracy,
          speed: location.coords.speed,
          heading: location.coords.heading,
          timestamp: new Date(location.timestamp)
        })
      }
    )

    return subscription
  } catch (error) {
    console.error('Failed to start foreground tracking:', error)
    return null
  }
}

// バックグラウンド位置追跡を開始
export async function startBackgroundTracking(
  options: {
    accuracy?: AccuracyLevel
    timeInterval?: number
    distanceInterval?: number
  } = {}
): Promise<boolean> {
  const {
    accuracy = 'balanced',
    timeInterval = 5000, // 5秒ごとに更新
    distanceInterval = 5 // 5m移動で更新
  } = options

  try {
    // バックグラウンド権限を確認（リクエストではなく確認のみ）
    const permStatus = await getPermissionStatus()
    if (permStatus.background !== 'granted') {
      console.warn('Background location permission not granted')
      return false
    }

    // バックグラウンドロケーションが利用可能か確認
    const isAvailable = await Location.isBackgroundLocationAvailableAsync()
    if (!isAvailable) {
      console.warn('Background location is not available on this device')
      return false
    }

    // タスクが既に登録されているか確認
    const isRegistered =
      await TaskManager.isTaskRegisteredAsync(LOCATION_TASK_NAME)
    if (isRegistered) {
      await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME)
    }

    // バックグラウンド位置追跡を開始
    await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
      accuracy: ACCURACY_MAP[accuracy],
      timeInterval,
      distanceInterval,
      // Android フォアグラウンドサービス設定
      foregroundService: {
        notificationTitle: '位置情報追跡中',
        notificationBody: 'バックグラウンドで位置情報を追跡しています',
        notificationColor: '#0066FF'
      },
      // iOS 設定
      activityType: Location.ActivityType.Other,
      showsBackgroundLocationIndicator: true,
      pausesUpdatesAutomatically: false,
      // iOSでバックグラウンド更新を確実にする
      deferredUpdatesInterval: timeInterval,
      deferredUpdatesDistance: distanceInterval
    })

    // 状態を保存
    await AsyncStorage.setItem(LOCATION_ENABLED_KEY, 'true')

    return true
  } catch (error) {
    console.error('Failed to start background tracking:', error)
    return false
  }
}

// バックグラウンド位置追跡を停止
export async function stopBackgroundTracking(): Promise<boolean> {
  try {
    const isRegistered =
      await TaskManager.isTaskRegisteredAsync(LOCATION_TASK_NAME)
    if (isRegistered) {
      await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME)
    }

    await AsyncStorage.setItem(LOCATION_ENABLED_KEY, 'false')

    return true
  } catch (error) {
    console.error('Failed to stop background tracking:', error)
    return false
  }
}

// バックグラウンド追跡状態を確認
export async function isBackgroundTrackingActive(): Promise<boolean> {
  try {
    return await TaskManager.isTaskRegisteredAsync(LOCATION_TASK_NAME)
  } catch {
    return false
  }
}

// 保存された追跡設定を取得
export async function getSavedTrackingState(): Promise<boolean> {
  try {
    const value = await AsyncStorage.getItem(LOCATION_ENABLED_KEY)
    return value === 'true'
  } catch {
    return false
  }
}

// 位置情報キューに追加（バックグラウンドで収集、後でサーバーに送信）
export async function addToLocationQueue(
  location: LocationData
): Promise<void> {
  try {
    const queueStr = await AsyncStorage.getItem(LOCATION_QUEUE_KEY)
    const queue: LocationData[] = queueStr ? JSON.parse(queueStr) : []

    queue.push(location)

    // 最大100件まで保持
    if (queue.length > 100) {
      queue.shift()
    }

    await AsyncStorage.setItem(LOCATION_QUEUE_KEY, JSON.stringify(queue))
  } catch (error) {
    console.error('Failed to add location to queue:', error)
  }
}

// 位置情報キューを取得してクリア
export async function flushLocationQueue(): Promise<LocationData[]> {
  try {
    const queueStr = await AsyncStorage.getItem(LOCATION_QUEUE_KEY)
    await AsyncStorage.removeItem(LOCATION_QUEUE_KEY)

    if (!queueStr) return []

    const parsed = JSON.parse(queueStr) as Array<{
      latitude: number
      longitude: number
      altitude: number | null
      accuracy: number | null
      speed: number | null
      heading: number | null
      timestamp: string
    }>

    // timestampをDateに変換
    return parsed.map((loc) => ({
      ...loc,
      timestamp: new Date(loc.timestamp)
    }))
  } catch (error) {
    console.error('Failed to flush location queue:', error)
    return []
  }
}

// バックグラウンドロケーションの利用可能性をチェック
export async function isBackgroundLocationAvailable(): Promise<boolean> {
  return await Location.isBackgroundLocationAvailableAsync()
}

// 位置情報サービスが有効かチェック
export async function isLocationServicesEnabled(): Promise<boolean> {
  return await Location.hasServicesEnabledAsync()
}
