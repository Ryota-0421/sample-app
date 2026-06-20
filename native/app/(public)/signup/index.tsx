import { useState, useCallback } from 'react'
import { ScrollView, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { signUpSupabase, setSessionTokens } from '@/lib/supabase'
import { YStack, Card, H2, Text } from 'tamagui'
import { SignUpForm } from './_SignUpForm'

export default function SignUpScreen() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)

  const handleSignUp = useCallback(
    async (_name: string, email: string, password: string) => {
      setIsLoading(true)

      try {
        // Supabaseで新規登録
        const {
          data: { session },
          error: authError
        } = await signUpSupabase({ email, password })

        if (authError) {
          Alert.alert('エラー', authError.message)
          setIsLoading(false)
          return
        }

        if (!session) {
          Alert.alert(
            '確認が必要です',
            'メールアドレスの確認リンクを送信しました。メールボックスをご確認ください。'
          )
          setIsLoading(false)
          return
        }

        // セッショントークンを設定
        const res = await setSessionTokens({
          access_token: session.access_token,
          refresh_token: session.refresh_token
        })

        if (res.status === 200) {
          router.replace('/(auth)/(tabs)/feed' as const)
        } else {
          Alert.alert('エラー', 'セッションの設定に失敗しました')
        }
      } catch (_error) {
        Alert.alert('エラー', 'アカウントの作成に失敗しました')
      } finally {
        setIsLoading(false)
      }
    },
    [router]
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
                <H2>新規登録</H2>
                <Text fontSize="$3" color="$gray10" textAlign="center">
                  アカウントを作成してはじめましょう
                </Text>
              </YStack>

              <SignUpForm onSignUp={handleSignUp} isLoading={isLoading} />
            </YStack>
          </Card>
        </YStack>
      </ScrollView>
    </SafeAreaView>
  )
}
