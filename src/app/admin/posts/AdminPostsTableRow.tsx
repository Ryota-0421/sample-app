'use client'

import { useState } from 'react'
import { Table, Text, Badge, Stack, Card, Group } from '@mantine/core'
import { formatDateTime } from '~/util/date'
import { AdminPostsTableActions } from './AdminPostsTableActions'
import { AdminPostDetailModal } from './AdminPostDetailModal'
import type { inferProcedureOutput } from '@trpc/server'
import type { AppRouter } from '~/server/router'

type AdminPostListData = inferProcedureOutput<
  AppRouter['post']['admin']['list']
>
type AdminPostListItem = AdminPostListData['data'][number]

type AdminPostsTableRowProps = {
  post: AdminPostListItem
  isMobile?: boolean
}

export function AdminPostsTableRow({
  post,
  isMobile
}: AdminPostsTableRowProps) {
  const [selectedPost, setSelectedPost] = useState<AdminPostListItem | null>(
    null
  )
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false)

  const handleViewDetails = () => {
    setSelectedPost(post)
    setIsDetailModalOpen(true)
  }

  // モバイル版: カード型表示
  if (isMobile) {
    return (
      <>
        <Card withBorder padding="md" radius="md">
          <Stack gap="sm">
            {/* タイトル */}
            <Text size="md" fw={600} lineClamp={2}>
              {post.title}
            </Text>

            {/* 著者 */}
            {post.author && (
              <Group gap="xs">
                <Text size="sm" c="dimmed">
                  著者:
                </Text>
                <Stack gap={0}>
                  <Text size="sm">{post.author.name}</Text>
                  <Text size="xs" c="dimmed">
                    {post.author.email}
                  </Text>
                </Stack>
              </Group>
            )}

            {/* ステータスと日時 */}
            <Group justify="space-between" wrap="wrap">
              <Badge variant="filled" color={post.published ? 'teal' : 'gray'}>
                {post.published ? '公開' : '非公開'}
              </Badge>
              <Text size="xs" c="dimmed">
                {formatDateTime(post.createdAt)}
              </Text>
            </Group>

            {/* アクションボタン */}
            <Group gap="xs" justify="flex-end">
              <AdminPostsTableActions
                postId={post.id}
                onViewDetails={handleViewDetails}
              />
            </Group>
          </Stack>
        </Card>

        <AdminPostDetailModal
          post={selectedPost}
          opened={isDetailModalOpen}
          onClose={() => setIsDetailModalOpen(false)}
        />
      </>
    )
  }

  // PC版: テーブル行表示
  return (
    <>
      <Table.Tr>
        <Table.Td>
          <Text lineClamp={1}>{post.title}</Text>
        </Table.Td>
        <Table.Td>
          {post.author ? (
            <Stack gap={0}>
              <Text size="sm">{post.author.name}</Text>
              <Text size="xs" c="dimmed">
                {post.author.email}
              </Text>
            </Stack>
          ) : (
            <Text c="dimmed">-</Text>
          )}
        </Table.Td>
        <Table.Td ta="center">
          <Badge
            variant="filled"
            color={post.published ? 'teal' : 'gray'}
            size="lg"
          >
            {post.published ? '公開' : '非公開'}
          </Badge>
        </Table.Td>
        <Table.Td>
          <Text size="sm" c="dimmed">
            {formatDateTime(post.createdAt)}
          </Text>
        </Table.Td>
        <Table.Td>
          <Text size="sm" c="dimmed">
            {formatDateTime(post.updatedAt)}
          </Text>
        </Table.Td>
        <Table.Td>
          <AdminPostsTableActions
            postId={post.id}
            onViewDetails={handleViewDetails}
          />
        </Table.Td>
      </Table.Tr>

      <AdminPostDetailModal
        post={selectedPost}
        opened={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
      />
    </>
  )
}
