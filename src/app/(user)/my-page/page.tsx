import { checkAuth } from '@/serverActions/auth'
import { serverApi } from '~/lib/trpc/server-api'
import { redirect } from 'next/navigation'
import { PAGINATION } from '@/const/pagination'
import { MyPageClient } from './MyPageClient'

export const dynamic = 'force-dynamic'

type SearchParams = {
  page?: string
  search?: string
  published?: string
}

export default async function MyPage({
  searchParams
}: {
  searchParams: Promise<SearchParams>
}) {
  const { isAuthenticated } = await checkAuth()
  if (!isAuthenticated) redirect('/signin')

  const api = await serverApi()
  const user = await api.user.user.findMyUser()

  const params = await searchParams
  const page = Number(params.page) || 1
  const pageSize = PAGINATION.DEFAULT_PAGE_SIZE
  const search = params.search || ''
  const publishedFilter = params.published

  const postsData = await api.post.user.myList({
    page,
    pageSize,
    search,
    sortField: 'createdAt',
    sortOrder: 'desc',
    published:
      publishedFilter === 'all' || !publishedFilter
        ? undefined
        : publishedFilter === 'published'
  })

  return (
    <MyPageClient
      user={user}
      postsData={postsData}
      currentPage={page}
      pageSize={pageSize}
    />
  )
}
