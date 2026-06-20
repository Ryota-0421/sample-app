'use client'

import { useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { signup } from '@/serverActions/auth'
import { notifications } from '@mantine/notifications'
import { signUpSchema } from '~/schema/auth'
import type { SignUpSchema } from '~/schema/auth'

// Mantine のコンポーネント
import {
  Box,
  Button,
  TextInput,
  PasswordInput,
  Title,
  Stack,
  Text,
  Group
} from '@mantine/core'
import { isProd } from '~/util/env'
import { FadeIn, TapReaction } from '~/components/animation'

export function SignupForm() {
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting }
  } = useForm<SignUpSchema>({
    resolver: zodResolver(signUpSchema)
  })

  const fillTestData = useCallback(() => {
    const timestamp = Date.now()
    setValue('name', `テストユーザー${timestamp}`)
    setValue('email', `test${timestamp}@if-tech.co.jp`)
    setValue('password', 'testJKuirhgol5tiuJNsiaufUFYUYuiskg')
  }, [setValue])

  const onSignupSubmit = useCallback(
    async (data: SignUpSchema) => {
      if (isSubmitting) return
      const result = await signup(data)
      if (result?.error) {
        // ユーザーが既に存在する場合のエラーチェック
        !isProd && console.log(result.error)
        if (
          result.error.includes('already') ||
          result.error.includes('User already registered') ||
          result.error.includes('duplicate key') ||
          result.error.includes('already exists') ||
          result.error.includes('user_already_exists')
        ) {
          notifications.show({
            title: 'エラー',
            message: 'このメールアドレスは既に登録されています',
            color: 'red'
          })
        } else {
          notifications.show({
            title: 'エラー',
            message: '登録に失敗しました。',
            color: 'red'
          })
        }
      }
    },
    [isSubmitting]
  )

  return (
    <FadeIn direction="none">
      <Box>
        <Stack gap="xs" mb="lg">
          <Title order={2} ta="center">
            新規登録
          </Title>
          <Text size="sm" c="dimmed" ta="center">
            新しいアカウントを作成してください
          </Text>
        </Stack>

        <Stack gap="1rem">
          {!isProd && (
            <Stack gap="xs">
              <Text size="sm" c="dimmed">
                テスト入力（開発環境のみ）
              </Text>
              <Group gap="xs">
                <Button
                  size="xs"
                  variant="light"
                  onClick={fillTestData}
                  disabled={isSubmitting}
                >
                  テストデータ入力
                </Button>
              </Group>
            </Stack>
          )}

          <TextInput
            label="名前"
            placeholder="山田太郎"
            {...register('name')}
            error={errors.name?.message}
            disabled={isSubmitting}
          />
          <TextInput
            label="メールアドレス"
            placeholder="example@email.com"
            {...register('email')}
            error={errors.email?.message}
            disabled={isSubmitting}
          />
          <PasswordInput
            label="パスワード"
            placeholder="8文字以上"
            {...register('password')}
            error={errors.password?.message}
            disabled={isSubmitting}
          />
          <TapReaction>
            <Button
              onClick={handleSubmit(onSignupSubmit)}
              loading={isSubmitting}
              variant="filled"
              size="md"
              fullWidth
            >
              新規登録
            </Button>
          </TapReaction>
        </Stack>
      </Box>
    </FadeIn>
  )
}
