import { useState } from 'react'
import { KeyboardAvoidingView, Platform } from 'react-native'
import { useRouter } from 'expo-router'
import { YStack, Input, Button, Text, XStack, Label } from 'tamagui'
import { FontAwesome } from '@expo/vector-icons'

type ResetPasswordFormProps = {
  onResetPassword: (email: string) => void
  isLoading: boolean
  isSuccess: boolean
}

export function ResetPasswordForm({
  onResetPassword,
  isLoading,
  isSuccess
}: ResetPasswordFormProps) {
  const router = useRouter()
  const [email, setEmail] = useState('')

  const handleSubmit = () => {
    if (!email.trim()) return
    onResetPassword(email)
  }

  if (isSuccess) {
    return (
      <YStack gap="$md" alignItems="center">
        <YStack
          backgroundColor="$green3"
          padding="$md"
          borderRadius="$4"
          alignItems="center"
        >
          <FontAwesome name="check-circle" size={48} color="#10b981" />
        </YStack>

        <YStack gap="$sm" alignItems="center">
          <Text fontSize="$5" fontWeight="600" textAlign="center">
            メールを送信しました
          </Text>
          <Text fontSize="$3" color="$gray10" textAlign="center">
            パスワードリセット用のリンクをメールで送信しました。
            メールボックスをご確認ください。
          </Text>
        </YStack>

        <Button
          size="$4"
          theme="blue"
          onPress={() => router.push('/(public)/signin' as const)}
          width="100%"
        >
          サインインページへ
        </Button>
      </YStack>
    )
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
    >
      <YStack gap="$md" flex={1}>
        <Text fontSize="$3" color="$gray10">
          登録済みのメールアドレスを入力してください。
          パスワードリセット用のリンクをメールで送信します。
        </Text>

        <YStack gap="$sm">
          <Label htmlFor="email" fontSize="$3" fontWeight="600">
            メールアドレス
          </Label>
          <Input
            id="email"
            placeholder="email@example.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            editable={!isLoading}
          />
        </YStack>

        <Button
          size="$4"
          theme="blue"
          onPress={handleSubmit}
          disabled={isLoading || !email.trim()}
        >
          {isLoading ? '送信中...' : 'リセットリンクを送信'}
        </Button>

        <XStack gap="$sm" justifyContent="center">
          <Text fontSize="$3" color="$gray10">
            パスワードを思い出しましたか？
          </Text>
          <Button
            size="$3"
            variant="outlined"
            onPress={() => router.push('/(public)/signin' as const)}
            disabled={isLoading}
          >
            サインインに戻る
          </Button>
        </XStack>
      </YStack>
    </KeyboardAvoidingView>
  )
}
