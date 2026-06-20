import { useState } from 'react'
import { ScrollView } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { nativeApi, showSuccess } from '@/lib/trpc'
import { YStack, Card, H2, Text } from 'tamagui'
import { ResetPasswordForm } from './_ResetPasswordForm'

export default function ResetPasswordScreen() {
  const [isSuccess, setIsSuccess] = useState(false)

  // デフォルトエラーハンドリングが適用され、成功時のみカスタム処理
  const resetPasswordMutation = nativeApi.auth.public.resetPassword.useMutation(
    {
      onSuccess: () => {
        setIsSuccess(true)
        showSuccess('パスワードリセットメールを送信しました')
      }
    }
  )

  const handleResetPassword = (email: string) => {
    resetPasswordMutation.mutate({ email })
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f9fafb' }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1 }}
      >
        <YStack padding="$md" gap="$md" flex={1} justifyContent="center">
          <Card padding="$md" backgroundColor="$background">
            <YStack gap="$md">
              {!isSuccess && (
                <YStack gap="$sm" alignItems="center">
                  <H2>パスワードリセット</H2>
                  <Text fontSize="$3" color="$gray10" textAlign="center">
                    パスワードをリセットします
                  </Text>
                </YStack>
              )}

              <ResetPasswordForm
                onResetPassword={handleResetPassword}
                isLoading={resetPasswordMutation.isPending}
                isSuccess={isSuccess}
              />
            </YStack>
          </Card>
        </YStack>
      </ScrollView>
    </SafeAreaView>
  )
}
