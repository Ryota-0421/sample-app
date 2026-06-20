import { useCallback, useEffect } from 'react'
import { ScrollView, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { useAuth } from '@/hooks/useAuth'
import { YStack, Card, H2, Text } from 'tamagui'
import { SignInForm } from './_SignInForm'

export default function SignInScreen() {
  const router = useRouter()
  const { signIn, loading, isAuthenticated } = useAuth()

  // 既にログイン済みの場合はホームへリダイレクト
  useEffect(() => {
    if (isAuthenticated) {
      router.replace('/(auth)/(tabs)/feed' as const)
    }
  }, [isAuthenticated, router])

  const handleSignIn = useCallback(
    async (email: string, password: string, _rememberMe: boolean) => {
      const { error } = await signIn({ email, password })

      if (error) {
        Alert.alert('エラー', error.message)
        return
      }

      // サインイン成功はuseAuthで自動的にリダイレクトされる
    },
    [signIn]
  )

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f9fafb' }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1 }}
      >
        <YStack padding="$md" gap="$md" flex={1} justifyContent="center">
          <Card padding="$md" backgroundColor="$background">
            <YStack gap="$md">
              <YStack gap="$sm" alignItems="center">
                <H2>サインイン</H2>
                <Text fontSize="$3" color="$gray10" textAlign="center">
                  アカウントにログインしてください
                </Text>
              </YStack>

              <SignInForm onSignIn={handleSignIn} isLoading={loading} />
            </YStack>
          </Card>
        </YStack>
      </ScrollView>
    </SafeAreaView>
  )
}
