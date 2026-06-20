'use client'
import { useState, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { AuthUser } from '~/lib/auth/types'
import { changeEmail } from '@/serverActions/auth'
import { emailChangeSchema } from '~/schema/auth'
import type { EmailChangeSchema } from '~/schema/auth'
import { FadeIn, TapReaction } from '@/components/animation'

// Mantineのコンポーネント
import { Box, Title, Text, TextInput, Button, Stack } from '@mantine/core'

type Props = {
  user: AuthUser
}

export const EmailChangeForm = ({ user }: Props) => {
  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<EmailChangeSchema>({
    resolver: zodResolver(emailChangeSchema)
  })
  const [message, setMessage] = useState<string | undefined>(undefined)

  const onSubmit = useCallback(async (data: EmailChangeSchema) => {
    const { email } = data
    const { error } = await changeEmail(email)

    if (error) {
      setMessage(`Error: ${error}`)
    } else {
      setMessage('メールアドレスを変更しました。')
    }
  }, [])

  return (
    <FadeIn direction="none">
      <Box>
        <Title order={2} mb="lg">
          メールアドレス変更
        </Title>

        <Text size="sm" mb="md">
          現在のメールアドレス: {user.email}
        </Text>

        <Stack gap="1rem">
          <Box>
            <TextInput
              id="email"
              label="新しいメールアドレス"
              placeholder="example@example.com"
              type="email"
              {...register('email')}
              error={errors.email?.message}
            />
          </Box>

          <TapReaction>
            <Button onClick={handleSubmit(onSubmit)} fullWidth>
              メールアドレスを変更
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
