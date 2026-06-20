import { useCallback } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import {
  signInSupabase,
  signUpSupabase,
  setSessionTokens
} from '@/lib/supabase'
import { Alert } from 'react-native'
import { YStack, Input, Button, Text, Label } from 'tamagui'
import { useRouter } from 'expo-router'
import { signInSchema, type SignInSchema } from '~/schema/auth'
import { TEST_ACCOUNTS } from '@/const/testAccounts'

export default function Auth() {
  const router = useRouter()
  const {
    control,
    handleSubmit,
    formState: { errors }
  } = useForm<SignInSchema>({
    resolver: zodResolver(signInSchema),
    defaultValues: __DEV__
      ? {
          email: TEST_ACCOUNTS.user.email,
          password: TEST_ACCOUNTS.user.password
        }
      : {
          email: '',
          password: ''
        }
  })

  const signInWithEmail = useCallback(async (data: SignInSchema) => {
    const {
      error,
      data: { session }
    } = await signInSupabase(data)

    if (error !== null) {
      Alert.alert('Error', error?.message)
      return
    }

    const res = await setSessionTokens({
      access_token: session?.access_token ?? '',
      refresh_token: session?.refresh_token ?? ''
    })

    if (res.status === 200) {
      router.replace({ pathname: '/(auth)/(tabs)/feed' })
    } else {
      Alert.alert('Error', 'セッションの設定に失敗しました')
    }
  }, [])

  const signUpWithEmail = useCallback(async (data: SignInSchema) => {
    const {
      data: { session },
      error
    } = await signUpSupabase(data)

    if (error !== null) {
      Alert.alert('Error', error.message)
      return
    }
    if (session === null) {
      Alert.alert(
        'Verification Needed',
        'Please check your inbox for email verification!'
      )
      return
    }

    const res = await setSessionTokens({
      access_token: session.access_token,
      refresh_token: session.refresh_token
    })

    if (res.status === 200) {
      router.replace({ pathname: '/(auth)/(tabs)/feed' })
    } else {
      Alert.alert('Error', 'セッションの設定に失敗しました')
    }
  }, [])

  return (
    <YStack gap="$md" marginTop="$5" paddingHorizontal="$md" width="100%">
      <YStack gap="$sm">
        <Label htmlFor="email">Email</Label>
        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              id="email"
              onChangeText={onChange}
              onBlur={onBlur}
              value={value}
              placeholder="email@address.com"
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
        <Label htmlFor="password">Password</Label>
        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              id="password"
              secureTextEntry
              onChangeText={onChange}
              onBlur={onBlur}
              value={value}
              placeholder="Password"
              borderColor={errors.password ? '$red10' : undefined}
            />
          )}
        />
        {errors.password && (
          <Text color="$red10" fontSize="$3">
            {errors.password.message}
          </Text>
        )}
      </YStack>

      <Button
        marginTop="$md"
        onPress={handleSubmit(signInWithEmail)}
        backgroundColor="$blue10"
      >
        Sign in
      </Button>
      <Button
        marginTop="$md"
        onPress={handleSubmit(signUpWithEmail)}
        backgroundColor="$green10"
      >
        Sign up
      </Button>
    </YStack>
  )
}
