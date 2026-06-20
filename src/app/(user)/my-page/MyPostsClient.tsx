'use client'

import { useState } from 'react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import type { RouteLiteral } from 'nextjs-routes'
import {
  Card,
  Title,
  Text,
  Stack,
  Button,
  Group,
  Badge,
  ActionIcon,
  Modal,
  Select,
  TextInput,
  Pagination,
  Flex,
  Box
} from '@mantine/core'
import {
  IconEdit,
  IconWorld,
  IconEyeOff,
  IconSearch
} from '@tabler/icons-react'
import { clientApi } from '~/lib/trpc/client-api'
import { UpdatePostForm } from '../posts/UpdatePostForm'
import { DeletePostButton } from '../posts/DeletePostButton'
import { CreatePostForm } from '../posts/CreatePostForm'
import type { PostListItem, PostMyListOutput } from '~/server/router/post'

type Props = {
  data: PostMyListOutput
  currentPage: number
  pageSize: number
}

export function MyPostsClient({ data, currentPage, pageSize }: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const [editingPost, setEditingPost] = useState<PostListItem | null>(null)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)

  const togglePublishMutation = clientApi.post.user.togglePublish.useMutation({
    onSuccess: () => router.refresh()
  })

  const posts = data.data || []
  const total = data.total || 0
  const totalPages = data.totalPages || 0

  const handleTogglePublish = async (postId: string) => {
    await togglePublishMutation.mutateAsync({ id: postId })
  }

  const handleEdit = (post: PostListItem) => {
    setEditingPost(post)
    setIsEditModalOpen(true)
  }

  const updateSearchParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value) {
      params.set(key, value)
    } else {
      params.delete(key)
    }
    if (key === 'search' || key === 'published') {
      params.delete('page')
    }
    router.push(`${pathname}?${params.toString()}` as RouteLiteral, {
      scroll: false
    })
  }

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', String(page))
    router.push(`${pathname}?${params.toString()}` as RouteLiteral, {
      scroll: false
    })
  }

  return (
    <>
      <Card withBorder shadow="sm" radius="md" p="lg">
        <Title order={3} mb="md">
          自分の記事
        </Title>

        <Group mb="md" justify="space-between">
          <TextInput
            placeholder="タイトルまたは内容で検索"
            leftSection={<IconSearch size={16} />}
            defaultValue={searchParams.get('search') || ''}
            onChange={(e) => updateSearchParam('search', e.target.value)}
            style={{ flex: 1, maxWidth: 300 }}
          />

          <Group>
            <Select
              value={searchParams.get('published') || 'all'}
              onChange={(value) =>
                updateSearchParam('published', value || 'all')
              }
              data={[
                { value: 'all', label: 'すべて' },
                { value: 'published', label: '公開中' },
                { value: 'unpublished', label: '非公開' }
              ]}
              style={{ width: 120 }}
            />

            <Button onClick={() => setIsCreateModalOpen(true)}>新規作成</Button>
          </Group>
        </Group>

        <Stack gap={0}>
          {posts.length === 0 ? (
            <Text ta="center" c="dimmed" py="xl">
              記事がありません
            </Text>
          ) : (
            posts.map((post: PostListItem) => (
              <Box
                key={post.id}
                p="md"
                style={{
                  borderBottom: '1px solid var(--mantine-color-gray-3)'
                }}
              >
                <Group justify="space-between" mb="xs">
                  <Title order={4}>{post.title}</Title>
                  <Badge
                    color={post.published ? 'green' : 'gray'}
                    variant="filled"
                    leftSection={
                      post.published ? (
                        <IconWorld size={12} />
                      ) : (
                        <IconEyeOff size={12} />
                      )
                    }
                  >
                    {post.published ? '公開' : '非公開'}
                  </Badge>
                </Group>

                <Text size="sm" lineClamp={2} mb="md">
                  {post.content || '内容なし'}
                </Text>

                <Group justify="space-between">
                  <Text size="xs" c="dimmed">
                    作成日:{' '}
                    {new Date(post.createdAt).toLocaleDateString('ja-JP')}
                  </Text>

                  <Group gap="xs">
                    <ActionIcon
                      variant="subtle"
                      color={post.published ? 'gray' : 'green'}
                      onClick={() => handleTogglePublish(post.id)}
                      title={post.published ? '非公開にする' : '公開する'}
                      loading={togglePublishMutation.isPending}
                    >
                      {post.published ? (
                        <IconEyeOff size={16} />
                      ) : (
                        <IconWorld size={16} />
                      )}
                    </ActionIcon>
                    <ActionIcon
                      variant="subtle"
                      onClick={() => handleEdit(post)}
                    >
                      <IconEdit size={16} />
                    </ActionIcon>
                    <DeletePostButton
                      postId={post.id}
                      onSuccess={() => router.refresh()}
                      iconOnly
                    />
                  </Group>
                </Group>
              </Box>
            ))
          )}
        </Stack>

        {totalPages > 1 && (
          <Flex justify="space-between" align="center" mt="md">
            <Text size="sm" c="dimmed">
              全{total}件中 {(currentPage - 1) * pageSize + 1}-
              {Math.min(currentPage * pageSize, total)}件を表示
            </Text>
            <Pagination
              value={currentPage}
              onChange={handlePageChange}
              total={totalPages}
              size="sm"
            />
          </Flex>
        )}
      </Card>

      {/* 新規作成モーダル */}
      <Modal
        opened={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="記事新規作成"
        size="lg"
      >
        <CreatePostForm
          onSuccess={() => {
            router.refresh()
            setIsCreateModalOpen(false)
          }}
        />
      </Modal>

      {/* 編集モーダル */}
      <Modal
        opened={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="記事編集"
        size="lg"
      >
        {editingPost && (
          <Stack>
            <UpdatePostForm
              post={editingPost}
              onSuccess={() => {
                router.refresh()
                setIsEditModalOpen(false)
              }}
            />
            <Button variant="light" onClick={() => setIsEditModalOpen(false)}>
              キャンセル
            </Button>
          </Stack>
        )}
      </Modal>
    </>
  )
}
