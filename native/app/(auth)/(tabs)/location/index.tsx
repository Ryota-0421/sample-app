import { useCallback, useState } from 'react'
import { ScrollView, Alert, Linking, Platform } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { YStack, Text, Switch, XStack, Button, Spinner, Card } from 'tamagui'
import { useLocation } from '@/hooks/useLocation'
import { nativeApi } from '@/lib/trpc'
import { LocationSettings } from './_LocationSettings'
import { isIos } from '@tamagui/core'
import { LocationMap } from './_LocationMap'

export default function LocationScreen() {
  const [isGettingLocation, setIsGettingLocation] = useState(false)
  const {
    currentLocation,
    isTracking,
    isBackgroundTracking,
    permissionStatus,
    isLoading,
    settings,
    requestForegroundPermission,
    requestBackgroundPermission,
    startForegroundTracking,
    stopForegroundTracking,
    startBackgroundTracking,
    stopBackgroundTracking,
    getCurrentLocation,
    refetchSettings
  } = useLocation()

  const updateSettingsMutation = nativeApi.location.settings.update.useMutation(
    {
      onSuccess: () => refetchSettings()
    }
  )

  const handleToggleForeground = useCallback(async () => {
    if (isTracking) {
      stopForegroundTracking()
    } else {
      const hasPermission = permissionStatus.foreground === 'granted'
      if (!hasPermission) {
        const granted = await requestForegroundPermission()
        if (!granted) {
          Alert.alert(
            '権限が必要です',
            '位置情報を使用するには、設定から権限を許可してください。',
            [
              { text: 'キャンセル', style: 'cancel' },
              { text: '設定を開く', onPress: () => Linking.openSettings() }
            ]
          )
          return
        }
      }
      await startForegroundTracking()
    }
  }, [
    isTracking,
    permissionStatus.foreground,
    requestForegroundPermission,
    startForegroundTracking,
    stopForegroundTracking
  ])

  const handleToggleBackground = useCallback(async () => {
    if (isBackgroundTracking) {
      await stopBackgroundTracking()
    } else {
      const hasPermission = permissionStatus.background === 'granted'
      if (!hasPermission) {
        const granted = await requestBackgroundPermission()
        if (!granted) {
          Alert.alert(
            'バックグラウンド権限が必要です',
            Platform.OS === 'ios'
              ? '「常に許可」を選択してください。'
              : 'バックグラウンドでの位置情報アクセスを許可してください。',
            [
              { text: 'キャンセル', style: 'cancel' },
              { text: '設定を開く', onPress: () => Linking.openSettings() }
            ]
          )
          return
        }
      }
      const success = await startBackgroundTracking()
      if (!success) {
        Alert.alert(
          'バックグラウンド追跡の開始に失敗しました',
          'デバイスでバックグラウンド位置情報がサポートされていないか、権限が不足しています。',
          [
            { text: 'OK', style: 'default' },
            { text: '設定を開く', onPress: () => Linking.openSettings() }
          ]
        )
      }
    }
  }, [
    isBackgroundTracking,
    permissionStatus.background,
    requestBackgroundPermission,
    startBackgroundTracking,
    stopBackgroundTracking
  ])

  const handleAccuracyChange = useCallback(
    async (accuracy: 'high' | 'balanced' | 'low') => {
      await updateSettingsMutation.mutateAsync({ accuracy })
    },
    [updateSettingsMutation]
  )

  const handleGetCurrentLocation = useCallback(async () => {
    // 権限がない場合はリクエスト
    if (permissionStatus.foreground !== 'granted') {
      const granted = await requestForegroundPermission()
      if (!granted) {
        Alert.alert(
          '権限が必要です',
          '位置情報を使用するには、設定から権限を許可してください。',
          [
            { text: 'キャンセル', style: 'cancel' },
            { text: '設定を開く', onPress: () => Linking.openSettings() }
          ]
        )
        return
      }
    }

    setIsGettingLocation(true)
    try {
      const location = await getCurrentLocation()
      if (!location) {
        Alert.alert(
          '位置情報を取得できませんでした',
          'iOSシミュレーターの場合は、Features > Location からシミュレート位置を設定してください。',
          [{ text: 'OK' }]
        )
      }
    } finally {
      setIsGettingLocation(false)
    }
  }, [
    permissionStatus.foreground,
    requestForegroundPermission,
    getCurrentLocation
  ])

  if (isLoading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f9fafb' }}>
        <YStack flex={1} alignItems="center" justifyContent="center">
          <Spinner size="large" color="$blue10" />
          <Text marginTop="$4">読み込み中...</Text>
        </YStack>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: '#f9fafb' }}
      edges={['bottom']}
    >
      <ScrollView showsVerticalScrollIndicator={false}>
        <YStack padding="$4" gap="$4">
          {/* TODO: Google Maps APIキー設定後に有効化 */}
          {isIos && (
            <LocationMap
              location={currentLocation}
              isTracking={isTracking || isBackgroundTracking}
            />
          )}

          {/* 現在位置 */}
          <Card padding="$4" bordered backgroundColor="$background">
            <Text fontSize="$5" fontWeight="bold" marginBottom="$2">
              現在位置
            </Text>
            {currentLocation ? (
              <YStack gap="$1">
                <Text color="$gray11">
                  緯度: {currentLocation.latitude.toFixed(6)}
                </Text>
                <Text color="$gray11">
                  経度: {currentLocation.longitude.toFixed(6)}
                </Text>
                {currentLocation.accuracy && (
                  <Text color="$gray11">
                    精度: {currentLocation.accuracy.toFixed(0)}m
                  </Text>
                )}
                {currentLocation.altitude !== null && (
                  <Text color="$gray11">
                    高度: {currentLocation.altitude.toFixed(1)}m
                  </Text>
                )}
                {currentLocation.speed !== null &&
                  currentLocation.speed > 0 && (
                    <Text color="$gray11">
                      速度: {(currentLocation.speed * 3.6).toFixed(1)}km/h
                    </Text>
                  )}
                <Text fontSize="$3" color="$gray9" marginTop="$2">
                  更新: {currentLocation.timestamp.toLocaleTimeString()}
                </Text>
              </YStack>
            ) : (
              <Text color="$gray10">位置情報なし</Text>
            )}
            <Button
              marginTop="$3"
              onPress={handleGetCurrentLocation}
              disabled={isGettingLocation}
              icon={isGettingLocation ? <Spinner size="small" /> : undefined}
            >
              {isGettingLocation ? '取得中...' : '現在位置を取得'}
            </Button>
          </Card>

          {/* 追跡設定 */}
          <Card padding="$4" bordered backgroundColor="$background">
            <Text fontSize="$5" fontWeight="bold" marginBottom="$4">
              追跡設定
            </Text>

            <XStack
              alignItems="center"
              justifyContent="space-between"
              marginBottom="$3"
            >
              <YStack flex={1}>
                <Text fontWeight="600">フォアグラウンド追跡</Text>
                <Text fontSize="$3" color="$gray10">
                  アプリ使用中の位置追跡
                </Text>
              </YStack>
              <Switch
                checked={isTracking}
                onCheckedChange={handleToggleForeground}
              >
                <Switch.Thumb animation="quick" />
              </Switch>
            </XStack>

            <XStack alignItems="center" justifyContent="space-between">
              <YStack flex={1}>
                <Text fontWeight="600">バックグラウンド追跡</Text>
                <Text fontSize="$3" color="$gray10">
                  アプリ非使用時も追跡
                </Text>
              </YStack>
              <Switch
                checked={isBackgroundTracking}
                onCheckedChange={handleToggleBackground}
              >
                <Switch.Thumb animation="quick" />
              </Switch>
            </XStack>
          </Card>

          {/* 精度設定 */}
          <LocationSettings
            accuracy={
              (settings?.accuracy as 'high' | 'balanced' | 'low') || 'balanced'
            }
            onAccuracyChange={handleAccuracyChange}
            isLoading={updateSettingsMutation.isPending}
          />

          {/* 権限状態 */}
          <Card padding="$4" bordered backgroundColor="$background">
            <Text fontSize="$5" fontWeight="bold" marginBottom="$2">
              権限状態
            </Text>
            <XStack gap="$2" alignItems="center" marginBottom="$1">
              <Text color="$gray11">フォアグラウンド:</Text>
              <Text
                color={
                  permissionStatus.foreground === 'granted'
                    ? '$green10'
                    : '$red10'
                }
                fontWeight="600"
              >
                {permissionStatus.foreground === 'granted'
                  ? '許可済み'
                  : permissionStatus.foreground === 'denied'
                    ? '拒否'
                    : '未設定'}
              </Text>
            </XStack>
            <XStack gap="$2" alignItems="center">
              <Text color="$gray11">バックグラウンド:</Text>
              <Text
                color={
                  permissionStatus.background === 'granted'
                    ? '$green10'
                    : '$red10'
                }
                fontWeight="600"
              >
                {permissionStatus.background === 'granted'
                  ? '許可済み'
                  : permissionStatus.background === 'denied'
                    ? '拒否'
                    : '未設定'}
              </Text>
            </XStack>
            <Button
              marginTop="$3"
              variant="outlined"
              onPress={() => Linking.openSettings()}
            >
              設定を開く
            </Button>
          </Card>

          {/* 注意事項 */}
          <Card
            padding="$4"
            bordered
            backgroundColor="$yellow2"
            borderColor="$yellow6"
          >
            <Text fontSize="$4" fontWeight="bold" color="$yellow11">
              注意事項
            </Text>
            <Text fontSize="$3" color="$yellow11" marginTop="$2">
              • バックグラウンド追跡はバッテリーを消費します
            </Text>
            <Text fontSize="$3" color="$yellow11">
              • 高精度設定はより多くのバッテリーを使用します
            </Text>
            <Text fontSize="$3" color="$yellow11">
              • 位置情報はサーバーに保存されます
            </Text>
          </Card>
        </YStack>
      </ScrollView>
    </SafeAreaView>
  )
}
