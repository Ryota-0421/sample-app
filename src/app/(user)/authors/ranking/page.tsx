import { AuthorRankingList } from './AuthorRankingList'

export const dynamic = 'force-dynamic'

export default function AuthorRankingPage() {
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-8">著者ランキング</h1>
      <AuthorRankingList />
    </div>
  )
}
