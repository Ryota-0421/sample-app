import { Box } from '@mantine/core'
import { serverApi } from '~/lib/trpc/server-api'
import { AdminPostsTable } from './AdminPostsTable'
import { PAGINATION } from '@/const/pagination'

// キャッシュ無効化: 管理者専用データを取得するため
export const dynamic = 'force-dynamic'

type SearchParams = {
  page?: string
  pageSize?: string
  search?: string
  sortField?: 'title' | 'author' | 'createdAt' | 'updatedAt'
  sortOrder?: 'asc' | 'desc'
}

export default async function AdminPostsPage({
  searchParams
}: {
  searchParams: SearchParams
}) {
  const api = await serverApi()

  const page = Number(searchParams.page) || 1
  const pageSize = Number(searchParams.pageSize) || PAGINATION.DEFAULT_PAGE_SIZE
  const search = searchParams.search || ''
  const sortField = searchParams.sortField || 'createdAt'
  const sortOrder = searchParams.sortOrder || 'desc'

  const data = await api.post.admin.list({
    page,
    pageSize,
    search,
    sortField,
    sortOrder
  })

  return (
    <Box p="xl">
      <AdminPostsTable data={data} currentPage={page} pageSize={pageSize} />
    </Box>
  )
}
