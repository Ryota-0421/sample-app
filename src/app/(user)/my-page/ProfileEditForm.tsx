'use client'

import { useState, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  TextInput,
  Button,
  Stack,
  Group,
  Box,
  Title,
  Text
} from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { clientApi } from '~/lib/trpc/client-api'
import { profileEditSchema } from '~/schema/user'
import type { ProfileEditSchema } from '~/schema/user'
import type { UserFindMyUserOutput } from '~/server/router/user'

type Props = {
  user: UserFindMyUserOutput | null
}

export function ProfileEditForm({ user }: Props) {
  const [isEditing, setIsEditing] = useState(false)
  const utils = clientApi.useUtils()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<ProfileEditSchema>({
    resolver: zodResolver(profileEditSchema),
    defaultValues: {
      name: user?.name || '',
      web: user?.web || '',
      avatar: user?.avatar || ''
    }
  })

  const updateMutation = clientApi.user.user.updateFromNative.useMutation({
    onSuccess: () => {
      notifications.show({
        title: '更新完了',
        message: 'プロフィールを更新しました',
        color: 'green'
      })
      setIsEditing(false)
      utils.user.user.findMyUser.invalidate()
    }
  })

  const onSubmit = useCallback(
    async (data: ProfileEditSchema) => {
      await updateMutation.mutateAsync({
        name: data.name,
        web: data.web || '',
        avatar: data.avatar || ''
      })
    },
    [updateMutation]
  )

  const handleCancel = useCallback(() => {
    reset({
      name: user?.name || '',
      web: user?.web || '',
      avatar: user?.avatar || ''
    })
    setIsEditing(false)
  }, [user, reset])

  if (!user) {
    return (
      <Box>
        <Text c="dimmed">ユーザー情報を読み込み中...</Text>
      </Box>
    )
  }

  return (
    <Box>
      <Title order={3} mb="md">
        プロフィール
      </Title>

      {!isEditing ? (
        <Stack>
          <div>
            <Text size="sm" c="dimmed">
              名前
            </Text>
            <Text size="lg" fw={500}>
              {user.name}
            </Text>
          </div>

          <div>
            <Text size="sm" c="dimmed">
              メールアドレス
            </Text>
            <Text>{user.email}</Text>
          </div>

          {user.web && (
            <div>
              <Text size="sm" c="dimmed">
                ウェブサイト
              </Text>
              <Text>{user.web}</Text>
            </div>
          )}

          <Button variant="light" onClick={() => setIsEditing(true)} mt="md">
            プロフィールを編集
          </Button>
        </Stack>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)}>
          <Stack>
            <div>
              <Text size="sm" c="dimmed">
                メールアドレス（変更不可）
              </Text>
              <Text>{user.email}</Text>
            </div>

            <TextInput
              label="名前"
              placeholder="名前を入力"
              {...register('name')}
              error={errors.name?.message}
              disabled={isSubmitting}
              required
            />

            <TextInput
              label="ウェブサイト"
              placeholder="https://example.com"
              {...register('web')}
              error={errors.web?.message}
              disabled={isSubmitting}
            />

            <TextInput
              label="アバターURL"
              placeholder="https://example.com/avatar.jpg"
              {...register('avatar')}
              error={errors.avatar?.message}
              disabled={isSubmitting}
            />

            <Group mt="md">
              <Button
                type="submit"
                loading={isSubmitting || updateMutation.isPending}
              >
                保存
              </Button>
              <Button
                variant="light"
                onClick={handleCancel}
                disabled={isSubmitting || updateMutation.isPending}
              >
                キャンセル
              </Button>
            </Group>
          </Stack>
        </form>
      )}
    </Box>
  )
}
