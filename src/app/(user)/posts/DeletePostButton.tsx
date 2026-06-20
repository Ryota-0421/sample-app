'use client'

import { useCallback } from 'react'
import { clientApi } from '~/lib/trpc/client-api'
import { Button, ActionIcon } from '@mantine/core'
import { IconTrash } from '@tabler/icons-react'
import { UI_CONSTANTS } from '@/const/ui'

type Props = {
  postId: string
  onSuccess: () => void
  iconOnly?: boolean
}

export const DeletePostButton = ({
  postId,
  onSuccess,
  iconOnly = false
}: Props) => {
  const deletePost = clientApi.post.user.delete.useMutation({
    onSuccess: () => onSuccess()
  })

  const handleDelete = useCallback(async () => {
    // tRPCのisPendingで二重送信防止
    if (deletePost.isPending) return
    if (window.confirm('本当に削除しますか？'))
      await deletePost.mutateAsync(postId)
  }, [deletePost, postId])

  if (iconOnly)
    return (
      <ActionIcon
        variant="light"
        color="red"
        onClick={handleDelete}
        loading={deletePost.isPending}
        disabled={deletePost.isPending}
        title="削除"
      >
        <IconTrash size={UI_CONSTANTS.ICON_SIZE.DEFAULT} />
      </ActionIcon>
    )

  return (
    <Button
      color="red"
      variant="filled"
      onClick={handleDelete}
      loading={deletePost.isPending}
      disabled={deletePost.isPending}
    >
      削除
    </Button>
  )
}
