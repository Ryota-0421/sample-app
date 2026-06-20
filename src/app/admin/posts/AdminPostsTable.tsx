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
import { AdminPostsSearchForm } from './AdminPostsSearchForm'
import { AdminPostsSortButton } from './AdminPostsSortButton'
import { AdminPostsTableRow } from './AdminPostsTableRow'
import { AdminPostsPagination } from './AdminPostsPagination'
import { UI_CONSTANTS } from '@/const/ui'
import {
  FadeIn,
  StaggerContainer,
  StaggerItem,
  TapReaction
} from '~/components/animation'
import type { inferProcedureOutput } from '@trpc/server'
import type { AppRouter } from '~/server/router'

type AdminPostListData = inferProcedureOutput<
  AppRouter['post']['admin']['list']
>

type AdminPostsTableProps = {
  data: AdminPostListData
  currentPage: number
  pageSize: number
}

export function AdminPostsTable({
  data,
  currentPage,
  pageSize
}: AdminPostsTableProps) {
  const posts = data.data
  const total = data.total
  const totalPages = data.totalPages
  const isMobile = useMediaQuery('(max-width: 768px)')

  return (
    <Card withBorder shadow="sm" radius="md" p="lg">
      <FadeIn>
        <Title order={3} mb="md">
          全ユーザーの記事一覧
        </Title>
      </FadeIn>

      <FadeIn delay={0.1}>
        <AdminPostsSearchForm />
      </FadeIn>

      {isMobile ? (
        <StaggerContainer>
          <Stack gap="md" mt="md">
            {posts.length === 0 ? (
              <Text ta="center" c="dimmed" py="xl">
                記事が見つかりません
              </Text>
            ) : (
              posts.map((post: AdminPostListData['data'][number]) => (
                <StaggerItem key={post.id}>
                  <AdminPostsTableRow post={post} isMobile />
                </StaggerItem>
              ))
            )}
          </Stack>
        </StaggerContainer>
      ) : (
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
                    <TapReaction>
                      <AdminPostsSortButton field="title" />
                    </TapReaction>
                  </Group>
                </Table.Th>
                <Table.Th w={UI_CONSTANTS.TABLE_COLUMN_WIDTH.AUTHOR}>
                  <Group gap="xs">
                    <Text>著者</Text>
                    <TapReaction>
                      <AdminPostsSortButton field="author" />
                    </TapReaction>
                  </Group>
                </Table.Th>
                <Table.Th
                  w={UI_CONSTANTS.TABLE_COLUMN_WIDTH.STATUS}
                  ta="center"
                >
                  公開状態
                </Table.Th>
                <Table.Th w={UI_CONSTANTS.TABLE_COLUMN_WIDTH.CREATED_AT}>
                  <Group gap="xs">
                    <Text>作成日時</Text>
                    <TapReaction>
                      <AdminPostsSortButton field="createdAt" />
                    </TapReaction>
                  </Group>
                </Table.Th>
                <Table.Th w={UI_CONSTANTS.TABLE_COLUMN_WIDTH.UPDATED_AT}>
                  <Group gap="xs">
                    <Text>更新日時</Text>
                    <TapReaction>
                      <AdminPostsSortButton field="updatedAt" />
                    </TapReaction>
                  </Group>
                </Table.Th>
                <Table.Th w="10%" ta="center">
                  操作
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <StaggerContainer>
              <Table.Tbody>
                {posts.length === 0 ? (
                  <Table.Tr>
                    <Table.Td colSpan={6} ta="center">
                      <Text c="dimmed">記事が見つかりません</Text>
                    </Table.Td>
                  </Table.Tr>
                ) : (
                  posts.map((post: AdminPostListData['data'][number]) => (
                    <StaggerItem key={post.id}>
                      <AdminPostsTableRow post={post} />
                    </StaggerItem>
                  ))
                )}
              </Table.Tbody>
            </StaggerContainer>
          </Table>
        </ScrollArea>
      )}

      <AdminPostsPagination
        currentPage={currentPage}
        pageSize={pageSize}
        total={total}
        totalPages={totalPages}
      />
    </Card>
  )
}
