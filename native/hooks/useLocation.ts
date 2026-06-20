import { useState, useEffect, useRef, useCallback } from 'react'
import type * as Location from 'expo-location'
import { AppState, type AppStateStatus } from 'react-native'
import * as LocationService from '../lib/location'
import { nativeApi } from '../lib/trpc'

export type UseLocationOptions = {
  autoStart?: boolean
  syncToServer?: boolean
  syncInterval?: number // サーバー同期間隔（ms）
  onLocationUpdate?: (location: LocationService.LocationData) => void
  onError?: (error: Error) => void
}

export function useLocation(options: UseLocationOptions = {}) {
  const {
    autoStart = false,
    syncToServer = true,
    syncInterval = 5000, // 5秒ごとにサーバーへ同期
    onLocationUpdate,
    onError
  } = options

  // 状態
  const [currentLocation, setCurrentLocation] =
    useState<LocationService.LocationData | null>(null)
  const [isTracking, setIsTracking] = useState(false)
  const [isBackgroundTracking, setIsBackgroundTracking] = useState(false)
  const [permissionStatus, setPermissionStatus] = useState<{
    foreground: Location.PermissionStatus | null
    background: Location.PermissionStatus | null
  }>({ foreground: null, background: null })
  const [isLoading, setIsLoading] = useState(true)

  // Refs
  const foregroundSubscription = useRef<Location.LocationSubscription | null>(
    null
  )
  const syncIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const appState = useRef(AppState.currentState)

  // tRPC mutations
  const saveBatchMutation = nativeApi.location.data.saveBatch.useMutation()

  // 設定を取得
  const { data: settings, refetch: refetchSettings } =
    nativeApi.location.settings.get.useQuery()

  // 権限状態を確認
  const checkPermissions = useCallback(async () => {
    const status = await LocationService.getPermissionStatus()
    setPermissionStatus({
      foreground: status.foreground as Location.PermissionStatus,
      background: status.background as Location.PermissionStatus
    })
    return status
  }, [])

  // フォアグラウンド権限をリクエスト
  const requestForegroundPermission = useCallback(async () => {
    const granted = await LocationService.requestForegroundPermission()
    await checkPermissions()
    return granted
  }, [checkPermissions])

  // バックグラウンド権限をリクエスト
  const requestBackgroundPermission = useCallback(async () => {
    const granted = await LocationService.requestBackgroundPermission()
    await checkPermissions()
    return granted
  }, [checkPermissions])

  // 現在位置を取得
  const getCurrentLocation = useCallback(async () => {
    try {
      const location = await LocationService.getCurrentLocation(
        (settings?.accuracy as LocationService.AccuracyLevel) || 'balanced'
      )
      if (location) {
        setCurrentLocation(location)
        onLocationUpdate?.(location)
      }
      return location
    } catch (error) {
      onError?.(error as Error)
      return null
    }
  }, [settings?.accuracy, onLocationUpdate, onError])

  // サーバーへ位置情報を同期
  const syncToServerFn = useCallback(async () => {
    if (!syncToServer) return

    try {
      const queue = await LocationService.flushLocationQueue()
      console.log('[Location] Queue size before sync:', queue.length)
      if (queue.length > 0) {
        await saveBatchMutation.mutateAsync({
          locations: queue.map((loc) => ({
            latitude: loc.latitude,
            longitude: loc.longitude,
            altitude: loc.altitude ?? undefined,
            accuracy:
              loc.accuracy != null && loc.accuracy > 0
                ? loc.accuracy
                : undefined,
            // speed/headingは-1の場合は取得不可を意味するので除外
            speed: loc.speed != null && loc.speed >= 0 ? loc.speed : undefined,
            heading:
              loc.heading != null && loc.heading >= 0 ? loc.heading : undefined,
            timestamp: loc.timestamp
          }))
        })
        console.log(`[Location] Synced ${queue.length} locations to server`)
      }
    } catch (error) {
      console.error('[Location] Failed to sync locations:', error)
      onError?.(error as Error)
    }
  }, [syncToServer, saveBatchMutation, onError])

  // フォアグラウンド追跡を開始
  const startForegroundTracking = useCallback(async () => {
    if (foregroundSubscription.current) {
      return true // 既に追跡中
    }

    const subscription = await LocationService.startForegroundTracking(
      (location) => {
        setCurrentLocation(location)
        onLocationUpdate?.(location)

        // キューに追加（サーバー同期用）
        if (syncToServer) {
          LocationService.addToLocationQueue(location)
          console.log('[Location] Added to queue:', location.timestamp)
        }
      },
      {
        accuracy:
          (settings?.accuracy as LocationService.AccuracyLevel) || 'balanced',
        timeInterval: settings?.updateInterval || 5000,
        distanceInterval: settings?.distanceFilter || 10
      }
    )

    if (subscription) {
      foregroundSubscription.current = subscription
      setIsTracking(true)

      // サーバー同期インターバルを開始
      if (syncToServer && !syncIntervalRef.current) {
        syncIntervalRef.current = setInterval(syncToServerFn, syncInterval)
      }

      return true
    }

    return false
  }, [settings, syncToServer, syncInterval, syncToServerFn, onLocationUpdate])

  // フォアグラウンド追跡を停止
  const stopForegroundTracking = useCallback(() => {
    if (foregroundSubscription.current) {
      foregroundSubscription.current.remove()
      foregroundSubscription.current = null
    }

    if (syncIntervalRef.current) {
      clearInterval(syncIntervalRef.current)
      syncIntervalRef.current = null
    }

    setIsTracking(false)

    // 残りの位置情報を同期
    syncToServerFn()
  }, [syncToServerFn])

  // バックグラウンド追跡を開始
  const startBackgroundTracking = useCallback(async () => {
    const success = await LocationService.startBackgroundTracking({
      accuracy:
        (settings?.accuracy as LocationService.AccuracyLevel) || 'balanced',
      timeInterval: settings?.updateInterval || 5000,
      distanceInterval: settings?.distanceFilter || 10
    })

    setIsBackgroundTracking(success)
    return success
  }, [settings])

  // バックグラウンド追跡を停止
  const stopBackgroundTracking = useCallback(async () => {
    const success = await LocationService.stopBackgroundTracking()
    if (success) {
      setIsBackgroundTracking(false)
      // 残りの位置情報を同期
      await syncToServerFn()
    }
    return success
  }, [syncToServerFn])

  // すべての追跡を停止
  const stopAllTracking = useCallback(async () => {
    stopForegroundTracking()
    await stopBackgroundTracking()
  }, [stopForegroundTracking, stopBackgroundTracking])

  // アプリ状態変更ハンドラ
  const handleAppStateChange = useCallback(
    async (nextAppState: AppStateStatus) => {
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === 'active'
      ) {
        // アプリがフォアグラウンドに戻った
        console.log('App returned to foreground')
        await syncToServerFn()
      }

      appState.current = nextAppState
    },
    [syncToServerFn]
  )

  // 初期化
  useEffect(() => {
    const initialize = async () => {
      setIsLoading(true)

      // 権限状態を確認
      await checkPermissions()

      // バックグラウンド追跡状態を確認
      const isBackgroundActive =
        await LocationService.isBackgroundTrackingActive()
      setIsBackgroundTracking(isBackgroundActive)

      // 自動開始
      if (autoStart) {
        const hasPermission = await requestForegroundPermission()
        if (hasPermission) {
          await startForegroundTracking()
        }
      }

      setIsLoading(false)
    }

    initialize()

    // アプリ状態の監視
    const subscription = AppState.addEventListener(
      'change',
      handleAppStateChange
    )

    // クリーンアップ
    return () => {
      subscription.remove()
      stopForegroundTracking()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return {
    // 状態
    currentLocation,
    isTracking,
    isBackgroundTracking,
    permissionStatus,
    isLoading,
    settings,

    // 権限
    requestForegroundPermission,
    requestBackgroundPermission,
    checkPermissions,

    // 追跡制御
    getCurrentLocation,
    startForegroundTracking,
    stopForegroundTracking,
    startBackgroundTracking,
    stopBackgroundTracking,
    stopAllTracking,

    // サーバー同期
    syncToServer: syncToServerFn,

    // 設定更新
    refetchSettings
  }
}
