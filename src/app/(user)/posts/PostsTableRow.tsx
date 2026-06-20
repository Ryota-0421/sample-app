'use client'

import { useCallback, useState } from 'react'
import Link, { type LinkProps } from 'next/link'
import {
  Table,
  Text,
  Badge,
  Group,
  ActionIcon,
  Modal,
  Stack,
  Button,
  Box,
  Title,
  Anchor
} from '@mantine/core'
import {
  IconEye,
  IconEdit,
  IconEyeOff,
  IconWorld,
  IconTag
} from '@tabler/icons-react'
import { formatDateTime } from '~/util/date'
import { UI_CONSTANTS } from '@/const/ui'
import { UpdatePostForm } from './UpdatePostForm'
import { DeletePostButton } from './DeletePostButton'
import { clientApi } from '~/lib/trpc/client-api'
import { useRouter } from 'next/navigation'
import type { PostListItem } from '~/server/router/post'

type PostsTableRowProps = {
  post: PostListItem
  isMobile?: boolean
}

type PostTagItem = NonNullable<PostListItem['tags']>[number]

export function PostsTableRow({ post, isMobile }: PostsTableRowProps) {
  const router = useRouter()
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)

  const togglePublishMutation = clientApi.post.user.togglePublish.useMutation({
    onSuccess: () => router.refresh()
  })

  const handleTogglePublish = useCallback(async () => {
    if (togglePublishMutation.isPending) return
    await togglePublishMutation.mutateAsync({ id: post.id })
  }, [togglePublishMutation, post.id])

  // モバイル版: カード型表示
  if (isMobile) {
    return (
      <>
        <Box
          p="md"
          style={{
            borderBottom: '1px solid var(--mantine-color-gray-3)'
          }}
        >
          <Stack gap="sm">
            {/* タイトル */}
            <Anchor
              component={Link}
              href={`/feed/${post.id}` as LinkProps['href']}
              size="md"
              fw={600}
            >
              {post.title}
            </Anchor>

            {/* 内容 */}
            <Text size="sm" c="dimmed" lineClamp={2}>
              {post.content || '-'}
            </Text>

            {/* タグ */}
            {post.tags && post.tags.length > 0 && (
              <Group gap={4}>
                {post.tags.map((postTag: PostTagItem) => (
                  <Badge
                    key={postTag.tag.id}
                    size="sm"
                    variant="light"
                    color={postTag.tag.color?.replace('#', '') || 'gray'}
                    leftSection={
                      <IconTag size={UI_CONSTANTS.ICON_SIZE.SMALL} />
                    }
                  >
                    {postTag.tag.name}
                  </Badge>
                ))}
              </Group>
            )}

            {/* ステータスと日時 */}
            <Group justify="space-between" wrap="wrap">
              <Badge
                variant="filled"
                color={post.published ? 'teal' : 'gray'}
                leftSection={
                  post.published ? (
                    <IconWorld size={UI_CONSTANTS.ICON_SIZE.SMALL} />
                  ) : (
                    <IconEyeOff size={UI_CONSTANTS.ICON_SIZE.SMALL} />
                  )
                }
              >
                {post.published ? '公開' : '非公開'}
              </Badge>
              <Text size="xs" c="dimmed">
                {formatDateTime(post.createdAt)}
              </Text>
            </Group>

            {/* アクションボタン */}
            <Group gap="xs" justify="flex-end">
              <Button
                variant="subtle"
                size="xs"
                leftSection={<IconEye size={16} />}
                onClick={() => setIsDetailModalOpen(true)}
              >
                詳細
              </Button>
              <Button
                variant="subtle"
                size="xs"
                color={post.published ? 'gray' : 'green'}
                leftSection={
                  post.published ? (
                    <IconEyeOff size={16} />
                  ) : (
                    <IconWorld size={16} />
                  )
                }
                onClick={handleTogglePublish}
                loading={togglePublishMutation.isPending}
              >
                {post.published ? '非公開' : '公開'}
              </Button>
              <Button
                variant="subtle"
                size="xs"
                leftSection={<IconEdit size={16} />}
                onClick={() => setIsEditModalOpen(true)}
              >
                編集
              </Button>
              <DeletePostButton
                postId={post.id}
                onSuccess={() => router.refresh()}
              />
            </Group>
          </Stack>
        </Box>

        {/* モーダルは共通 */}
        <Modal
          opened={isDetailModalOpen}
          onClose={() => setIsDetailModalOpen(false)}
          title="記事詳細"
          size="lg"
        >
          <Stack>
            <Box>
              <Text size="xs" c="dimmed">
                タイトル
              </Text>
              <Title order={3}>{post.title}</Title>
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
                  post.tags.map((postTag: PostTagItem) => (
                    <Badge
                      key={postTag.tag.id}
                      size="sm"
                      variant="light"
                      color={postTag.tag.color?.replace('#', '') || 'gray'}
                      leftSection={
                        <IconTag size={UI_CONSTANTS.ICON_SIZE.SMALL} />
                      }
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
              <Button
                variant="light"
                onClick={() => {
                  setIsDetailModalOpen(false)
                  setIsEditModalOpen(true)
                }}
              >
                編集
              </Button>
              <Button onClick={() => setIsDetailModalOpen(false)}>
                閉じる
              </Button>
            </Group>
          </Stack>
        </Modal>

        <Modal
          opened={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          title="記事編集"
          size="lg"
        >
          <Stack>
            <UpdatePostForm
              post={post}
              onSuccess={() => {
                router.refresh()
                setIsEditModalOpen(false)
              }}
            />
            <Button variant="light" onClick={() => setIsEditModalOpen(false)}>
              キャンセル
            </Button>
          </Stack>
        </Modal>
      </>
    )
  }

  // PC版: テーブル行表示
  return (
    <>
      <Table.Tr>
        <Table.Td>
          <Anchor
            component={Link}
            href={`/feed/${post.id}` as LinkProps['href']}
            size="sm"
            lineClamp={2}
          >
            {post.title}
          </Anchor>
        </Table.Td>
        <Table.Td>
          <Text size="sm" lineClamp={2}>
            {post.content || '-'}
          </Text>
        </Table.Td>
        <Table.Td>
          <Group gap={4}>
            {post.tags && post.tags.length > 0 ? (
              post.tags.map((postTag: PostTagItem) => (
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
                -
              </Text>
            )}
          </Group>
        </Table.Td>
        <Table.Td>
          <Badge
            variant="filled"
            color={post.published ? 'teal' : 'gray'}
            size="lg"
            leftSection={
              post.published ? (
                <IconWorld size={UI_CONSTANTS.ICON_SIZE.SMALL} />
              ) : (
                <IconEyeOff size={UI_CONSTANTS.ICON_SIZE.SMALL} />
              )
            }
          >
            {post.published ? '公開' : '非公開'}
          </Badge>
        </Table.Td>
        <Table.Td>
          <Text size="sm">{formatDateTime(post.createdAt)}</Text>
        </Table.Td>
        <Table.Td>
          <Text size="sm">{formatDateTime(post.updatedAt)}</Text>
        </Table.Td>
        <Table.Td>
          <Group gap="xs">
            <ActionIcon
              variant="subtle"
              onClick={() => setIsDetailModalOpen(true)}
            >
              <IconEye size={UI_CONSTANTS.ICON_SIZE.DEFAULT} />
            </ActionIcon>
            <ActionIcon
              variant="subtle"
              color={post.published ? 'gray' : 'green'}
              onClick={handleTogglePublish}
              disabled={togglePublishMutation.isPending}
              title={post.published ? '非公開にする' : '公開する'}
            >
              {post.published ? (
                <IconEyeOff size={UI_CONSTANTS.ICON_SIZE.DEFAULT} />
              ) : (
                <IconWorld size={UI_CONSTANTS.ICON_SIZE.DEFAULT} />
              )}
            </ActionIcon>
            <ActionIcon
              variant="subtle"
              onClick={() => setIsEditModalOpen(true)}
            >
              <IconEdit size={UI_CONSTANTS.ICON_SIZE.DEFAULT} />
            </ActionIcon>
            <DeletePostButton
              postId={post.id}
              onSuccess={() => router.refresh()}
              iconOnly
            />
          </Group>
        </Table.Td>
      </Table.Tr>

      {/* 詳細モーダル */}
      <Modal
        opened={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        title="記事詳細"
        size="lg"
      >
        <Stack>
          <Box>
            <Text size="xs" c="dimmed">
              タイトル
            </Text>
            <Title order={3}>{post.title}</Title>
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
                post.tags.map((postTag: PostTagItem) => (
                  <Badge
                    key={postTag.tag.id}
                    size="sm"
                    variant="light"
                    color={postTag.tag.color?.replace('#', '') || 'gray'}
                    leftSection={
                      <IconTag size={UI_CONSTANTS.ICON_SIZE.SMALL} />
                    }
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
            <Button
              variant="light"
              onClick={() => {
                setIsDetailModalOpen(false)
                setIsEditModalOpen(true)
              }}
            >
              編集
            </Button>
            <Button onClick={() => setIsDetailModalOpen(false)}>閉じる</Button>
          </Group>
        </Stack>
      </Modal>

      {/* 編集モーダル */}
      <Modal
        opened={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="記事編集"
        size="lg"
      >
        <Stack>
          <UpdatePostForm
            post={post}
            onSuccess={() => {
              router.refresh()
              setIsEditModalOpen(false)
            }}
          />
          <Button variant="light" onClick={() => setIsEditModalOpen(false)}>
            キャンセル
          </Button>
        </Stack>
      </Modal>
    </>
  )
}
