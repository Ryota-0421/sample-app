import { serverApi } from '~/lib/trpc/server-api'
import { UsersTableClient } from './UsersTableClient'

// キャッシュ無効化: 管理者専用データ（全ユーザー情報）を取得するため
export const dynamic = 'force-dynamic'

export default async function UsersPage() {
  const api = await serverApi()
  const initialData = await api.user.admin.list({})

  return <UsersTableClient initialData={initialData} />
}
