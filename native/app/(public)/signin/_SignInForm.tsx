import { useState } from 'react'
import { KeyboardAvoidingView, Platform } from 'react-native'
import { useRouter } from 'expo-router'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { YStack, Input, Button, Text, XStack, Label, Checkbox } from 'tamagui'
import { FontAwesome } from '@expo/vector-icons'
import { signInSchema, type SignInSchema } from '~/schema/auth'

type SignInFormProps = {
  onSignIn: (email: string, password: string, rememberMe: boolean) => void
  isLoading: boolean
}

export function SignInForm({ onSignIn, isLoading }: SignInFormProps) {
  const router = useRouter()
  const [showPassword, setShowPassword] = useState(false)

  const {
    control,
    handleSubmit,
    formState: { errors, isValid }
  } = useForm<SignInSchema>({
    resolver: zodResolver(signInSchema),
    mode: 'onChange',
    defaultValues: __DEV__
      ? {
          email: 'user@if-tech.co.jp',
          password: 'testJKuirhgol5tiuJNsiaufUFYUYuiskg',
          rememberMe: true
        }
      : {
          email: '',
          password: '',
          rememberMe: true
        }
  })

  const onSubmit = (data: SignInSchema) => {
    onSignIn(data.email, data.password, data.rememberMe || false)
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
    >
      <YStack gap="$md" flex={1}>
        <YStack gap="$sm">
          <Label htmlFor="email" fontSize="$3" fontWeight="600">
            メールアドレス
          </Label>
          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                id="email"
                placeholder="email@example.com"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                editable={!isLoading}
                borderColor={errors.email ? '$red10' : undefined}
              />
            )}
          />
          {errors.email && (
            <Text color="$red10" fontSize="$3">
              {errors.email.message}
            </Text>
          )}
        </YStack>

        <YStack gap="$sm">
          <Label htmlFor="password" fontSize="$3" fontWeight="600">
            パスワード
          </Label>
          <XStack gap="$sm" alignItems="center">
            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  id="password"
                  placeholder="パスワードを入力"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="current-password"
                  editable={!isLoading}
                  flex={1}
                  borderColor={errors.password ? '$red10' : undefined}
                />
              )}
            />
            <Button
              size="$3"
              icon={
                <FontAwesome
                  name={showPassword ? 'eye-slash' : 'eye'}
                  size={16}
                  color="#6b7280"
                />
              }
              onPress={() => setShowPassword(!showPassword)}
              chromeless
            />
          </XStack>
          {errors.password && (
            <Text color="$red10" fontSize="$3">
              {errors.password.message}
            </Text>
          )}
        </YStack>

        <XStack justifyContent="space-between" alignItems="center">
          <XStack gap="$sm" alignItems="center">
            <Controller
              control={control}
              name="rememberMe"
              render={({ field: { onChange, value } }) => (
                <Checkbox
                  id="remember"
                  checked={value}
                  onCheckedChange={onChange}
                  disabled={isLoading}
                >
                  <Checkbox.Indicator>
                    <FontAwesome name="check" size={12} color="white" />
                  </Checkbox.Indicator>
                </Checkbox>
              )}
            />
            <Label htmlFor="remember" fontSize="$3">
              ログイン状態を保持
            </Label>
          </XStack>

          <Button
            size="$2"
            variant="outlined"
            onPress={() => router.push('/(public)/reset-password')}
            disabled={isLoading}
          >
            パスワードを忘れた
          </Button>
        </XStack>

        <Button
          size="$4"
          theme="blue"
          onPress={handleSubmit(onSubmit)}
          disabled={isLoading || !isValid}
        >
          {isLoading ? 'サインイン中...' : 'サインイン'}
        </Button>

        <XStack gap="$sm" justifyContent="center">
          <Text fontSize="$3" color="$gray10">
            アカウントをお持ちでない方は
          </Text>
          <Button
            size="$3"
            variant="outlined"
            onPress={() => router.push('/(public)/signup')}
            disabled={isLoading}
          >
            新規登録
          </Button>
        </XStack>
      </YStack>
    </KeyboardAvoidingView>
  )
}
