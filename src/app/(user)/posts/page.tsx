import { Box } from '@mantine/core'
import { serverApi } from '~/lib/trpc/server-api'
import { CreatePostSection } from './CreatePostSection'
import { PostsTable } from './PostsTable'
import { PAGINATION } from '@/const/pagination'

// キャッシュ無効化: ユーザー固有データを取得するため
export const dynamic = 'force-dynamic'

type SearchParams = {
  page?: string
  pageSize?: string
  search?: string
  sortField?: 'title' | 'createdAt' | 'updatedAt'
  sortOrder?: 'asc' | 'desc'
}

export default async function PostsPage({
  searchParams
}: {
  searchParams: Promise<SearchParams>
}) {
  const api = await serverApi()
  const params = await searchParams

  const page = Number(params.page) || 1
  const pageSize = Number(params.pageSize) || PAGINATION.DEFAULT_PAGE_SIZE
  const search = params.search || ''
  const sortField = params.sortField || 'createdAt'
  const sortOrder = params.sortOrder || 'desc'

  const data = await api.post.user.myList({
    page,
    pageSize,
    search,
    sortField,
    sortOrder
  })

  return (
    <Box p="xl">
      <CreatePostSection />
      <PostsTable data={data} currentPage={page} pageSize={pageSize} />
    </Box>
  )
}
