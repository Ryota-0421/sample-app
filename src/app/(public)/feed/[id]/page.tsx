import { notFound } from 'next/navigation'
import { serverApi } from '~/lib/trpc/server-api'
import { prisma } from '~/prisma/prismaClient'
import { checkAuth } from '~/serverActions/auth'
import { FeedDetailContent } from './FeedDetailContent'

// キャッシュ無効化: 認証状態により異なるデータを返すため
export const dynamic = 'force-dynamic'

// ISR設定を無効化（セキュリティリスクのため）
// export const revalidate = 360

// 動的パラメータの型定義
type PageProps = {
  params: Promise<{
    id: string
  }>
}

// ビルド時に静的生成するパラメータを定義
export async function generateStaticParams() {
  try {
    // 直接Prismaを使用して公開済みの投稿を取得（認証不要）
    const posts = await prisma.post.findMany({
      where: {
        published: true
      },
      select: {
        id: true
      },
      take: 100 // 最大100件
    })

    // 各投稿のIDをパラメータとして返す
    return posts.map((post) => ({
      id: post.id
    }))
  } catch (error) {
    // ビルド時にDBに接続できない場合は空配列を返す
    // ページは最初のリクエスト時に動的生成される
    console.warn('generateStaticParams failed, using fallback:', error)
    return []
  }
}

// メタデータの生成（SEO対策）
export async function generateMetadata({ params }: PageProps) {
  const { id } = await params
  const api = await serverApi()

  try {
    // 公開APIを使用（認証不要）
    const post = await api.post.public.find(id)

    if (!post) {
      return {
        title: '投稿が見つかりません'
      }
    }

    return {
      title: post.title,
      description: post.content?.slice(0, 160) || '投稿の詳細'
    }
  } catch {
    return {
      title: '投稿が見つかりません'
    }
  }
}

// 投稿詳細ページコンポーネント
export default async function PostDetailPage({ params }: PageProps) {
  const { id } = await params
  const api = await serverApi()

  if (!id) notFound()

  // 認証状態を確認
  const { isAuthenticated } = await checkAuth()

  // 認証済みの場合はuser.find（自分の非公開記事も閲覧可能）
  // 未認証の場合はpublic.find（公開記事のみ）
  let post: Awaited<ReturnType<typeof api.post.user.find>> | undefined
  try {
    if (isAuthenticated) {
      post = await api.post.user.find(id)
    } else {
      post = await api.post.public.find(id)
    }
  } catch {
    notFound()
  }
  if (!post) notFound()

  return (
    <FeedDetailContent
      post={post}
      isDev={process.env.NODE_ENV === 'development'}
    />
  )
}
