import { Container } from '@mantine/core'
import { serverApi } from '~/lib/trpc/server-api'
import FeedContent from './FeedContent'

export default async function FeedPage() {
  const api = await serverApi()

  // 初期データをサーバーサイドでフェッチ
  const initialData = await api.post.public.feed({
    page: 1,
    pageSize: 20,
    search: ''
  })

  return (
    <Container size="xl" py="xl">
      <FeedContent initialData={initialData} />
    </Container>
  )
}
