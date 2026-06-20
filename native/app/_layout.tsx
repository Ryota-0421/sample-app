// バックグラウンドタスクの登録（最初にインポート）
import '../lib/locationTask'

import { useEffect } from 'react'
import { Stack } from 'expo-router'
import * as Sentry from '@sentry/react-native'
import * as SplashScreen from 'expo-splash-screen'
import { TamaguiProvider } from 'tamagui'
import { ToastProvider, ToastViewport } from '@tamagui/toast'
import tamaguiConfig from '../tamagui.config'
import { useFonts } from 'expo-font'
import { FontAwesome } from '@expo/vector-icons'

import { NativeTRPCProvider } from '../lib/trpc'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { DebugNavigation } from '../components/DebugNavigation'

const sentryDsn = process.env.EXPO_PUBLIC_SENTRY_DSN

Sentry.init({
  dsn: sentryDsn,
  enabled: !!sentryDsn && !__DEV__,
  // 本番のみ tracing を 0.1 サンプル（Web Phase 1 と同率）
  tracesSampleRate: 0.1,
  sendDefaultPii: false,
  // ネイティブクラッシュも収集
  enableNative: true,
  // クラッシュフリー率測定のためにセッション送信
  enableAutoSessionTracking: true,
  // SDK 内部ログを本番で抑止
  debug: false,
  beforeSend(event) {
    // tRPC client が付与する Authorization ヘッダーを scrubbing
    if (event.request?.headers) {
      const headers = event.request.headers
      delete headers.authorization
      delete headers.Authorization
      delete headers.cookie
      delete headers.Cookie
    }
    return event
  }
})

export { ErrorBoundary } from 'expo-router'

export const unstable_settings = {
  initialRouteName: '(public)'
}

SplashScreen.preventAutoHideAsync()

function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    ...FontAwesome.font
  })

  useEffect(() => {
    if (error) throw error
  }, [error])

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync()
    }
  }, [loaded])

  return (
    <TamaguiProvider config={tamaguiConfig}>
      <ToastProvider>
        <GestureHandlerRootView>
          <NativeTRPCProvider>
            <Stack screenOptions={{ headerShown: false }} />
            <ToastViewport />
            <DebugNavigation />
          </NativeTRPCProvider>
        </GestureHandlerRootView>
      </ToastProvider>
    </TamaguiProvider>
  )
}

export default Sentry.wrap(RootLayout)
