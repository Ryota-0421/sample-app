'use client'

import { useCallback } from 'react'
import { ActionIcon, Group } from '@mantine/core'
import { IconEye, IconTrash } from '@tabler/icons-react'
import { clientApi } from '~/lib/trpc/client-api'
import { UI_CONSTANTS } from '@/const/ui'
import { useRouter } from 'next/navigation'

type AdminPostsTableActionsProps = {
  postId: string
  onViewDetails: () => void
}

export function AdminPostsTableActions({
  postId,
  onViewDetails
}: AdminPostsTableActionsProps) {
  const router = useRouter()
  const deletePost = clientApi.post.admin.delete.useMutation({
    onSuccess: () => {
      router.refresh()
    }
  })

  const handleDelete = useCallback(async () => {
    if (deletePost.isPending) return
    if (window.confirm('本当にこの記事を削除しますか？')) {
      await deletePost.mutateAsync(postId)
    }
  }, [deletePost, postId])

  return (
    <Group gap="xs" justify="center">
      <ActionIcon
        variant="light"
        color="blue"
        onClick={onViewDetails}
        title="詳細を見る"
      >
        <IconEye size={UI_CONSTANTS.ICON_SIZE.DEFAULT} />
      </ActionIcon>
      <ActionIcon
        variant="light"
        color="red"
        onClick={handleDelete}
        title="削除"
        loading={deletePost.isPending}
      >
        <IconTrash size={UI_CONSTANTS.ICON_SIZE.DEFAULT} />
      </ActionIcon>
    </Group>
  )
}
