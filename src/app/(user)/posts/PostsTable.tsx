'use client'

import {
  Table,
  ScrollArea,
  Group,
  Text,
  Card,
  Title,
  Stack
} from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import { PostsSearchForm } from './PostsSearchForm'
import { PostsSortButton } from './PostsSortButton'
import { PostsTableRow } from './PostsTableRow'
import { PostsPagination } from './PostsPagination'
import { UI_CONSTANTS } from '@/const/ui'
import { FadeIn, StaggerContainer, StaggerItem } from '@/components/animation'
import type { PostMyListOutput, PostListItem } from '~/server/router/post'

type PostsTableProps = {
  data: PostMyListOutput
  currentPage: number
  pageSize: number
}

export function PostsTable({ data, currentPage, pageSize }: PostsTableProps) {
  const posts = data.data
  const total = data.total
  const totalPages = data.totalPages
  const isMobile = useMediaQuery('(max-width: 768px)')

  return (
    <Card withBorder shadow="sm" radius="md" p="lg">
      <FadeIn>
        <Title order={2} size="h4" mb="md">
          記事一覧
        </Title>
      </FadeIn>

      <FadeIn delay={0.1}>
        <PostsSearchForm />
      </FadeIn>

      {isMobile ? (
        <StaggerContainer>
          <Stack gap="md" mt="md">
            {posts.length === 0 ? (
              <Text ta="center" c="dimmed" py="xl">
                記事がありません
              </Text>
            ) : (
              posts.map((post: PostListItem) => (
                <StaggerItem key={post.id}>
                  <PostsTableRow post={post} isMobile />
                </StaggerItem>
              ))
            )}
          </Stack>
        </StaggerContainer>
      ) : (
        <FadeIn delay={0.2}>
          <ScrollArea>
            <Table
              striped
              highlightOnHover
              withTableBorder
              withColumnBorders
              styles={{
                tr: {
                  transition: 'background-color 0.2s',
                  '&:hover': {
                    backgroundColor: 'var(--mantine-color-blue-0)'
                  }
                }
              }}
            >
              <Table.Thead>
                <Table.Tr>
                  <Table.Th w={UI_CONSTANTS.TABLE_COLUMN_WIDTH.TITLE}>
                    <Group gap="xs">
                      <Text>タイトル</Text>
                      <PostsSortButton field="title" />
                    </Group>
                  </Table.Th>
                  <Table.Th w={UI_CONSTANTS.TABLE_COLUMN_WIDTH.CONTENT}>
                    内容
                  </Table.Th>
                  <Table.Th w="150px">タグ</Table.Th>
                  <Table.Th w={UI_CONSTANTS.TABLE_COLUMN_WIDTH.STATUS}>
                    ステータス
                  </Table.Th>
                  <Table.Th w={UI_CONSTANTS.TABLE_COLUMN_WIDTH.CREATED_AT}>
                    <Group gap="xs">
                      <Text>作成日時</Text>
                      <PostsSortButton field="createdAt" />
                    </Group>
                  </Table.Th>
                  <Table.Th w={UI_CONSTANTS.TABLE_COLUMN_WIDTH.UPDATED_AT}>
                    <Group gap="xs">
                      <Text>更新日時</Text>
                      <PostsSortButton field="updatedAt" />
                    </Group>
                  </Table.Th>
                  <Table.Th w={UI_CONSTANTS.TABLE_COLUMN_WIDTH.ACTIONS}>
                    操作
                  </Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {posts.length === 0 ? (
                  <Table.Tr>
                    <Table.Td colSpan={7}>
                      <Text ta="center" c="dimmed" py="xl">
                        記事がありません
                      </Text>
                    </Table.Td>
                  </Table.Tr>
                ) : (
                  posts.map((post: PostListItem) => (
                    <PostsTableRow key={post.id} post={post} />
                  ))
                )}
              </Table.Tbody>
            </Table>
          </ScrollArea>
        </FadeIn>
      )}

      <PostsPagination
        currentPage={currentPage}
        pageSize={pageSize}
        total={total}
        totalPages={totalPages}
      />
    </Card>
  )
}
