'use client'

import { useCallback, useState } from 'react'
import { Modal, Button, Text, Stack, ActionIcon, Alert } from '@mantine/core'
import { IconTrash, IconAlertCircle } from '@tabler/icons-react'
import { notifications } from '@mantine/notifications'
import { clientApi } from '~/lib/trpc/client-api'

type Props = {
  userId: string
  userName?: string
  onSuccess: () => void
}

export const DeleteUserButton = ({ userId, userName, onSuccess }: Props) => {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const deleteUserMutation = clientApi.user.admin.deleteUser.useMutation()
  const currentUserQuery = clientApi.user.user.findMyUser.useQuery()

  const handleDelete = useCallback(async () => {
    await deleteUserMutation.mutateAsync({
      userId,
      deleteRelatedData: true
    })

    notifications.show({
      title: '削除完了',
      message: 'ユーザーを削除しました',
      color: 'green'
    })

    setIsModalOpen(false)
    onSuccess()
  }, [deleteUserMutation, userId, onSuccess])

  // 自分自身は削除できない
  const isCurrentUser = currentUserQuery.data?.id === userId

  return (
    <>
      <ActionIcon
        variant="subtle"
        color="red"
        onClick={() => setIsModalOpen(true)}
        disabled={isCurrentUser}
        title={isCurrentUser ? '自分自身は削除できません' : 'ユーザーを削除'}
      >
        <IconTrash size={16} />
      </ActionIcon>

      <Modal
        opened={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="ユーザーの削除確認"
        centered
      >
        <Stack>
          <Alert
            icon={<IconAlertCircle size={16} />}
            color="red"
            variant="light"
          >
            <Text size="sm">
              この操作は取り消せません。ユーザーとその関連データがすべて削除されます。
            </Text>
          </Alert>

          <Text>
            ユーザーID: <strong>{userId}</strong>
            {userName && (
              <>
                <br />
                ユーザー名: <strong>{userName}</strong>
              </>
            )}
          </Text>

          <Text size="sm" c="dimmed">
            このユーザーが作成した投稿も削除されます。
          </Text>

          <Stack gap="xs">
            <Button
              color="red"
              onClick={handleDelete}
              loading={deleteUserMutation.isPending}
              fullWidth
            >
              削除する
            </Button>
            <Button
              variant="default"
              onClick={() => setIsModalOpen(false)}
              fullWidth
            >
              キャンセル
            </Button>
          </Stack>
        </Stack>
      </Modal>
    </>
  )
}
