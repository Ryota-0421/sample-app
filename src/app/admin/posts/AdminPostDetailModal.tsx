'use client'

import {
  Modal,
  Stack,
  Box,
  Text,
  Title,
  Group,
  Badge,
  Button
} from '@mantine/core'
import { IconTag } from '@tabler/icons-react'
import { formatDateTime } from '~/util/date'
import { UI_CONSTANTS } from '@/const/ui'
import type { inferProcedureOutput } from '@trpc/server'
import type { AppRouter } from '~/server/router'

type AdminPostListData = inferProcedureOutput<
  AppRouter['post']['admin']['list']
>
type AdminPostListItem = AdminPostListData['data'][number]
type AdminPostTagItem = NonNullable<AdminPostListItem['tags']>[number]

type AdminPostDetailModalProps = {
  post: AdminPostListItem | null
  opened: boolean
  onClose: () => void
}

export function AdminPostDetailModal({
  post,
  opened,
  onClose
}: AdminPostDetailModalProps) {
  if (!post) return null

  return (
    <Modal opened={opened} onClose={onClose} title="記事詳細" size="lg">
      <Stack>
        <Box>
          <Text size="xs" c="dimmed">
            タイトル
          </Text>
          <Title order={3}>{post.title}</Title>
        </Box>
        <Box>
          <Text size="xs" c="dimmed">
            著者
          </Text>
          {post.author ? (
            <Stack gap={2}>
              <Text>{post.author.name}</Text>
              <Text size="sm" c="dimmed">
                {post.author.email}
              </Text>
            </Stack>
          ) : (
            <Text c="dimmed">著者情報なし</Text>
          )}
        </Box>
        <Box>
          <Text size="xs" c="dimmed">
            内容
          </Text>
          <Text style={{ whiteSpace: 'pre-wrap' }}>
            {post.content || '内容がありません'}
          </Text>
        </Box>
        <Box>
          <Text size="xs" c="dimmed">
            タグ
          </Text>
          <Group gap={4}>
            {post.tags && post.tags.length > 0 ? (
              post.tags.map((postTag: AdminPostTagItem) => (
                <Badge
                  key={postTag.tag.id}
                  size="sm"
                  variant="light"
                  color={postTag.tag.color?.replace('#', '') || 'gray'}
                  leftSection={<IconTag size={UI_CONSTANTS.ICON_SIZE.SMALL} />}
                >
                  {postTag.tag.name}
                </Badge>
              ))
            ) : (
              <Text size="sm" c="dimmed">
                タグなし
              </Text>
            )}
          </Group>
        </Box>
        <Group>
          <Box>
            <Text size="xs" c="dimmed">
              公開状態
            </Text>
            <Badge color={post.published ? 'green' : 'gray'}>
              {post.published ? '公開' : '非公開'}
            </Badge>
          </Box>
          <Box>
            <Text size="xs" c="dimmed">
              作成日時
            </Text>
            <Text size="sm">{formatDateTime(post.createdAt)}</Text>
          </Box>
          <Box>
            <Text size="xs" c="dimmed">
              更新日時
            </Text>
            <Text size="sm">{formatDateTime(post.updatedAt)}</Text>
          </Box>
        </Group>
        <Group justify="flex-end">
          <Button onClick={onClose}>閉じる</Button>
        </Group>
      </Stack>
    </Modal>
  )
}
