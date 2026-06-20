'use client'

import { useCallback, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { resetPassword } from '@/serverActions/auth'
import { notifications } from '@mantine/notifications'
import { passwordResetSchema } from '~/schema/auth'
import type { PasswordResetSchema } from '~/schema/auth'

// Mantineのコンポーネント
import { Box, Title, TextInput, Button, Text, Stack } from '@mantine/core'
import { FadeIn, TapReaction } from '~/components/animation'

export const PasswordResetForm = () => {
  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<PasswordResetSchema>({
    resolver: zodResolver(passwordResetSchema)
  })
  const [message, setMessage] = useState<string | null>(null)

  const onSubmit = useCallback(async (data: PasswordResetSchema) => {
    const { email } = data
    const { error } = await resetPassword(email)

    if (error) {
      notifications.show({
        title: 'エラー',
        message: 'パスワードリセットに失敗しました',
        color: 'red'
      })
      setMessage(`Error: ${error}`)
    } else {
      notifications.show({
        title: '送信完了',
        message:
          'パスワードリセットリクエストを送りました。メールを確認してください。',
        color: 'blue'
      })
      setMessage(
        'パスワードリセットリクエストを送りました。メールを確認してください。'
      )
    }
  }, [])

  return (
    <FadeIn direction="none">
      <Box>
        <Title order={2} mb="lg">
          パスワードリセット
        </Title>

        <Stack gap="1rem">
          <Box mb="md">
            <TextInput
              id="email"
              label="メールアドレス"
              placeholder="example@example.com"
              type="email"
              {...register('email')}
              error={errors.email?.message}
            />
          </Box>

          <TapReaction>
            <Button
              type="submit"
              fullWidth
              onClick={handleSubmit(onSubmit)}
              variant="filled"
              size="md"
            >
              パスワードリセット申請する
            </Button>
          </TapReaction>
        </Stack>

        {message && (
          <Text c="red" size="sm" mt="md">
            {message}
          </Text>
        )}
      </Box>
    </FadeIn>
  )
}
