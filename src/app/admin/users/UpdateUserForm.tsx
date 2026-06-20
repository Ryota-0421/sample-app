'use client'

import { clientApi } from '~/lib/trpc/client-api'
import { useCallback, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { TextInput, Button, Box, Flex, Fieldset, Select } from '@mantine/core'
import { userUpdateSchema } from '~/schema/user'
import type { UserUpdateSchema } from '~/schema/user'
import type { UserListItem } from '~/server/router/user'

type Props = {
  user: UserListItem
  onSuccess: () => void
}

export const UpdateUserForm = ({ user, onSuccess }: Props) => {
  const [role, setRole] = useState(user.role)
  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<UserUpdateSchema>({
    resolver: zodResolver(userUpdateSchema),
    defaultValues: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar || '',
      web: user.web || ''
    }
  })

  const updateUser = clientApi.user.user.update.useMutation({ onSuccess })

  const onSubmit = useCallback(
    async (data: UserUpdateSchema) => {
      await updateUser.mutateAsync({
        ...data,
        id: user.id,
        role: role as 'USER' | 'ADMIN'
      })
    },
    [updateUser, user, role]
  )

  return (
    <Box w={{ maxWidth: 300 }} mx="auto">
      <Fieldset>
        <TextInput
          label="名前"
          placeholder="名前を入力してください"
          {...register('name')}
          error={errors.name?.message}
          required
          mb={16}
        />
        <TextInput
          label="メール"
          placeholder="メールアドレスを入力してください"
          {...register('email')}
          error={errors.email?.message}
          required
          mb={16}
        />
        <Select
          label="ロール"
          placeholder="ロールを選択"
          data={[
            { value: 'USER', label: '一般ユーザー' },
            { value: 'ADMIN', label: '管理者' }
          ]}
          value={role}
          onChange={(value) => setRole(value as 'USER' | 'ADMIN')}
          required
          mb={16}
        />
        <Flex>
          <Button onClick={handleSubmit(onSubmit)}>更新</Button>
        </Flex>
      </Fieldset>
    </Box>
  )
}
