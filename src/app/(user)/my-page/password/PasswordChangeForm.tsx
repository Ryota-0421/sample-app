'use client'
import { useState, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { changePassword } from '@/serverActions/auth'
import { passwordChangeSchema } from '~/schema/auth'
import type { PasswordChangeSchema } from '~/schema/auth'
import { FadeIn, TapReaction } from '@/components/animation'

import { Box, Title, PasswordInput, Button, Text, Stack } from '@mantine/core'

export const PasswordChangeForm = () => {
  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<PasswordChangeSchema>({
    resolver: zodResolver(passwordChangeSchema)
  })

  const [message, setMessage] = useState<string | undefined>(undefined)

  const onSubmit = useCallback(async (data: PasswordChangeSchema) => {
    const { password } = data
    const { error } = await changePassword(password)

    if (error) {
      setMessage(`Error: ${error}`)
    } else {
      setMessage('パスワードを変更しました。')
    }
  }, [])

  return (
    <FadeIn direction="none">
      <Box>
        <Title order={2} mb="lg">
          パスワード変更
        </Title>

        <Stack gap="1rem">
          <Box>
            <PasswordInput
              id="password"
              label="新しいパスワード"
              placeholder="新しいパスワードを入力"
              {...register('password')}
              error={errors.password?.message}
            />
          </Box>

          <TapReaction>
            <Button onClick={handleSubmit(onSubmit)} fullWidth>
              パスワードを変更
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
