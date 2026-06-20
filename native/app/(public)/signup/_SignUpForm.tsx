import { useState } from 'react'
import { KeyboardAvoidingView, Platform } from 'react-native'
import { useRouter } from 'expo-router'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { YStack, Input, Button, Text, XStack, Label, Checkbox } from 'tamagui'
import { FontAwesome } from '@expo/vector-icons'
import { signUpSchema, type SignUpSchema } from '~/schema/auth'

type SignUpFormProps = {
  onSignUp: (name: string, email: string, password: string) => void
  isLoading: boolean
}

export function SignUpForm({ onSignUp, isLoading }: SignUpFormProps) {
  const router = useRouter()
  const [showPassword, setShowPassword] = useState(false)
  const [agreeToTerms, setAgreeToTerms] = useState(false)

  const {
    control,
    handleSubmit,
    formState: { errors, isValid }
  } = useForm<SignUpSchema & { confirmPassword: string }>({
    resolver: zodResolver(
      signUpSchema
        .extend({
          confirmPassword: signUpSchema.shape.password
        })
        .refine((data) => data.password === data.confirmPassword, {
          message: 'パスワードが一致しません',
          path: ['confirmPassword']
        })
    ),
    mode: 'onChange',
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: ''
    }
  })

  const onSubmit = (data: SignUpSchema & { confirmPassword: string }) => {
    if (!agreeToTerms) return
    onSignUp(data.name, data.email, data.password)
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
    >
      <YStack gap="$md" flex={1}>
        <YStack gap="$sm">
          <Label htmlFor="name" fontSize="$3" fontWeight="600">
            お名前
          </Label>
          <Controller
            control={control}
            name="name"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                id="name"
                placeholder="山田 太郎"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                autoComplete="name"
                editable={!isLoading}
                borderColor={errors.name ? '$red10' : undefined}
              />
            )}
          />
          {errors.name && (
            <Text color="$red10" fontSize="$3">
              {errors.name.message}
            </Text>
          )}
        </YStack>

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
                  placeholder="8文字以上のパスワード"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="new-password"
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

        <YStack gap="$sm">
          <Label htmlFor="confirmPassword" fontSize="$3" fontWeight="600">
            パスワード（確認）
          </Label>
          <Controller
            control={control}
            name="confirmPassword"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                id="confirmPassword"
                placeholder="パスワードを再入力"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete="new-password"
                editable={!isLoading}
                borderColor={errors.confirmPassword ? '$red10' : undefined}
              />
            )}
          />
          {errors.confirmPassword && (
            <Text color="$red10" fontSize="$3">
              {errors.confirmPassword.message}
            </Text>
          )}
        </YStack>

        <XStack gap="$sm" alignItems="center">
          <Checkbox
            id="terms"
            checked={agreeToTerms}
            onCheckedChange={(checked) => setAgreeToTerms(checked === true)}
            disabled={isLoading}
          >
            <Checkbox.Indicator>
              <FontAwesome name="check" size={12} color="white" />
            </Checkbox.Indicator>
          </Checkbox>
          <Label htmlFor="terms" fontSize="$3" flex={1}>
            利用規約とプライバシーポリシーに同意します
          </Label>
        </XStack>

        <Button
          size="$4"
          theme="blue"
          onPress={handleSubmit(onSubmit)}
          disabled={isLoading || !isValid || !agreeToTerms}
        >
          {isLoading ? 'アカウント作成中...' : 'アカウントを作成'}
        </Button>

        <XStack gap="$sm" justifyContent="center">
          <Text fontSize="$3" color="$gray10">
            既にアカウントをお持ちの方は
          </Text>
          <Button
            size="$3"
            variant="outlined"
            onPress={() => router.push('/(public)/signin' as const)}
            disabled={isLoading}
          >
            サインイン
          </Button>
        </XStack>
      </YStack>
    </KeyboardAvoidingView>
  )
}
