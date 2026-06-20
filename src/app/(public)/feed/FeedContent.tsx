'use client'

import { useState, useEffect } from 'react'
import {
  Card,
  Text,
  Title,
  Group,
  Stack,
  Pagination,
  Loader,
  Center,
  Button,
  TextInput,
  SimpleGrid,
  Box
} from '@mantine/core'
import { IconArticle, IconSearch, IconFileOff } from '@tabler/icons-react'
import Link from 'next/link'
import { clientApi } from '~/lib/trpc/client-api'
import type { PublicFeedReturnType } from '~/server/router/post'
import PostCard from '~/components/PostCard'
import { supabase } from '~/lib/supabase/client-browser'
import {
  FadeIn,
  StaggerContainer,
  StaggerItem,
  ScaleOnHover
} from '~/components/animation'

type FeedContentProps = {
  initialData?: PublicFeedReturnType
}

export default function FeedContent({ initialData }: FeedContentProps) {
  const [currentPage, setCurrentPage] = useState(1)
  const [searchQuery, setSearchQuery] = useState('')
  const [isLoggedIn, setIsLoggedIn] = useState(false)

  // ログイン状態をチェック
  useEffect(() => {
    const checkAuth = async () => {
      const { data } = await supabase.auth.getUser()
      setIsLoggedIn(!!data.user)
    }
    checkAuth()
  }, [])

  // 通常の公開記事を取得
  const { data, isLoading } = clientApi.post.public.feed.useQuery(
    {
      page: currentPage,
      pageSize: 20,
      search: searchQuery
    },
    {
      initialData,
      refetchOnMount: false,
      refetchOnWindowFocus: false
    }
  )

  // 表示するデータ
  const displayData = data?.data

  return (
    <Stack gap="xl">
      {/* ヘッダーセクション */}
      <FadeIn>
        <Box>
          <Group justify="space-between" mb="lg" wrap="wrap" gap="md">
            <Title order={1} size="h2">
              公開記事フィード
            </Title>
            {isLoggedIn && (
              <Button
                component={Link}
                href="/posts"
                variant="light"
                leftSection={<IconArticle size={18} />}
                size="md"
              >
                自分の記事一覧
              </Button>
            )}
          </Group>

          {/* 検索バー */}
          <TextInput
            placeholder="キーワードで検索..."
            leftSection={<IconSearch size={20} />}
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.currentTarget.value)
              setCurrentPage(1)
            }}
            size="md"
            radius="md"
            styles={{
              input: {
                '&:focus': {
                  borderColor: 'var(--mantine-color-blue-6)'
                }
              }
            }}
          />
        </Box>
      </FadeIn>

      {/* 記事一覧 */}
      {isLoading ? (
        <Center py={80}>
          <Stack align="center" gap="md">
            <Loader size="lg" />
            <Text c="dimmed">読み込み中...</Text>
          </Stack>
        </Center>
      ) : !displayData || displayData.length === 0 ? (
        <Card
          withBorder
          shadow="sm"
          radius="md"
          p="xl"
          style={{
            backgroundColor: 'var(--mantine-color-gray-0)'
          }}
        >
          <Stack align="center" gap="md" py="xl">
            <IconFileOff
              size={48}
              stroke={1.5}
              color="var(--mantine-color-gray-5)"
            />
            <Stack align="center" gap="xs">
              <Text size="lg" fw={500} c="dimmed">
                {searchQuery
                  ? '検索結果が見つかりませんでした'
                  : '記事がありません'}
              </Text>
              <Text size="sm" c="dimmed" ta="center">
                {searchQuery
                  ? '別のキーワードで検索してみてください'
                  : 'まだ公開されている記事がありません'}
              </Text>
            </Stack>
          </Stack>
        </Card>
      ) : (
        <>
          {/* グリッドレイアウト */}
          <StaggerContainer>
            <SimpleGrid
              cols={{ base: 1, sm: 1, md: 2, lg: 2 }}
              spacing={{ base: 'md', sm: 'lg' }}
            >
              {displayData.map((post: (typeof displayData)[number]) => (
                <StaggerItem key={post.id}>
                  <ScaleOnHover>
                    <PostCard post={post} linkHref={`/feed/${post.id}`} />
                  </ScaleOnHover>
                </StaggerItem>
              ))}
            </SimpleGrid>
          </StaggerContainer>

          {/* ページネーション */}
          {data && data.totalPages > 1 && (
            <Card
              withBorder
              shadow="sm"
              radius="md"
              p="lg"
              style={{
                backgroundColor: 'var(--mantine-color-gray-0)'
              }}
            >
              <Stack gap="md">
                <Text size="sm" c="dimmed" ta="center">
                  全 {data.total} 件中 {(currentPage - 1) * 20 + 1} -{' '}
                  {Math.min(currentPage * 20, data.total)} 件を表示
                </Text>
                <Center>
                  <Pagination
                    value={currentPage}
                    onChange={setCurrentPage}
                    total={data.totalPages}
                    size="md"
                    radius="md"
                    withEdges
                  />
                </Center>
              </Stack>
            </Card>
          )}
        </>
      )}
    </Stack>
  )
}
