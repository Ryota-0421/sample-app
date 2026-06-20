import { useEffect } from 'react'
import { Stack } from 'expo-router'
import { useRouter } from 'expo-router'
import { useAuth } from '@/hooks/useAuth'
import { View, ActivityIndicator } from 'react-native'

export default function AuthLayout() {
  const router = useRouter()
  const { isAuthenticated, loading } = useAuth()

  useEffect(() => {
    // 認証チェック（ローディング完了後のみ）
    if (!loading && !isAuthenticated) {
      router.replace('/(public)/signin' as const)
    }
  }, [isAuthenticated, loading, router])

  // ローディング中は画面を表示
  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    )
  }

  // 未認証の場合は何も表示しない（リダイレクト処理が行われる）
  if (!isAuthenticated) return <></>

  // 認証済みの場合は子ルートを表示
  return (
    <Stack
      screenOptions={{
        headerShown: false
      }}
    >
      <Stack.Screen name="(tabs)" />
    </Stack>
  )
}
