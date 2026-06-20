import { Flex } from '@mantine/core'
import { serverApi } from '~/lib/trpc/server-api'
import { TagManagementClient } from './TagManagementClient'

// キャッシュ無効化: 管理者専用ページのため
export const dynamic = 'force-dynamic'

export default async function AdminTagsPage() {
  const api = await serverApi()
  const initialData = await api.tag.public.list()

  return (
    <Flex p={{ base: 'sm', md: 'xl' }} direction="column" gap="md">
      <TagManagementClient initialData={initialData} />
    </Flex>
  )
}
