import type { User, Tag } from '@prisma/client'

// ==========================================
// 著者ランキング・スコア計算
// ==========================================

/**
 * 著者の活動スコア計算用の型
 */
export type AuthorStats = {
  user: User
  postCount: number
  publishedPostCount: number
  totalViews: number
  totalLikes: number
  uniqueTagCount: number
  recentPostCount: number // 30日以内の投稿数
  averagePostLength: number
}

/**
 * 著者ランキングスコアの計算
 * 複数の要素を考慮した総合的なスコアを算出
 */
export const calculateAuthorScore = (stats: AuthorStats): number => {
  let score = 0

  // 投稿数による基本スコア
  score += stats.postCount * 10

  // 公開投稿のボーナス（非公開より価値が高い）
  score += stats.publishedPostCount * 15

  // エンゲージメントスコア
  score += stats.totalViews * 0.1
  score += stats.totalLikes * 5

  // タグの多様性ボーナス（最大50点）
  score += Math.min(stats.uniqueTagCount * 5, 50)

  // アクティブ度ボーナス（最近の投稿が多いほど高スコア）
  score += stats.recentPostCount * 20

  // 記事の充実度（平均文字数によるボーナス、最大30点）
  const qualityBonus = Math.min((stats.averagePostLength / 100) * 2, 30)
  score += qualityBonus

  return Math.round(score)
}

/**
 * 著者のレベル判定
 */
export const getAuthorLevel = (
  score: number
): {
  level: number
  title: string
  nextLevelScore: number
} => {
  const levels = [
    { min: 0, level: 1, title: '初心者' },
    { min: 100, level: 2, title: '投稿者' },
    { min: 300, level: 3, title: '常連投稿者' },
    { min: 600, level: 4, title: 'アクティブライター' },
    { min: 1000, level: 5, title: 'プロライター' },
    { min: 1500, level: 6, title: 'エキスパート' },
    { min: 2000, level: 7, title: 'マスター' },
    { min: 3000, level: 8, title: 'レジェンド' }
  ]

  for (let i = levels.length - 1; i >= 0; i--) {
    if (score >= levels[i].min) {
      const nextLevel = levels[i + 1]
      return {
        level: levels[i].level,
        title: levels[i].title,
        nextLevelScore: nextLevel ? nextLevel.min : 999999
      }
    }
  }

  return { level: 1, title: '初心者', nextLevelScore: 100 }
}

/**
 * 著者の成長率計算
 * 前月と今月の活動を比較
 */
export const calculateGrowthRate = (
  currentMonthPosts: number,
  previousMonthPosts: number
): number => {
  if (previousMonthPosts === 0) {
    return currentMonthPosts > 0 ? 100 : 0
  }

  const rate =
    ((currentMonthPosts - previousMonthPosts) / previousMonthPosts) * 100
  return Math.round(rate)
}

/**
 * 著者の専門分野判定
 * 最も多く使用しているタグから専門分野を判定
 */
export const getAuthorSpecialties = (
  tagUsage: { tag: Tag; count: number }[]
): string[] => {
  // 使用回数でソート
  const sorted = tagUsage.sort((a, b) => b.count - a.count)

  // 上位3つを専門分野として返す
  return sorted
    .slice(0, 3)
    .filter((item) => item.count >= 3) // 3回以上使用したタグのみ
    .map((item) => item.tag.name)
}

/**
 * 著者ランキングのソート
 * スコアと追加条件でソート
 */
export const sortAuthorRanking = (
  authors: Array<AuthorStats & { score: number }>,
  sortBy: 'score' | 'posts' | 'recent' | 'engagement' = 'score'
): Array<AuthorStats & { score: number; rank: number }> => {
  const sorted = [...authors]

  switch (sortBy) {
    case 'posts':
      sorted.sort((a, b) => b.postCount - a.postCount)
      break
    case 'recent':
      sorted.sort((a, b) => b.recentPostCount - a.recentPostCount)
      break
    case 'engagement':
      sorted.sort(
        (a, b) =>
          b.totalViews + b.totalLikes * 10 - (a.totalViews + a.totalLikes * 10)
      )
      break
    default:
      sorted.sort((a, b) => b.score - a.score)
  }

  // ランク付け（同スコアは同順位）
  const result: Array<AuthorStats & { score: number; rank: number }> = []
  let currentRank = 1

  for (let i = 0; i < sorted.length; i++) {
    // 前の著者と同じスコアの場合は同じランクを使用
    if (i > 0 && sorted[i].score === sorted[i - 1].score) {
      result.push({ ...sorted[i], rank: currentRank })
    } else {
      currentRank = i + 1
      result.push({ ...sorted[i], rank: currentRank })
    }
  }

  return result
}

/**
 * 著者のバッジ判定
 */
export const getAuthorBadges = (stats: AuthorStats): string[] => {
  const badges: string[] = []

  // 投稿数バッジ
  if (stats.postCount >= 100) badges.push('💯 100投稿達成')
  else if (stats.postCount >= 50) badges.push('🎯 50投稿達成')
  else if (stats.postCount >= 10) badges.push('📝 10投稿達成')

  // エンゲージメントバッジ
  if (stats.totalLikes >= 1000) badges.push('❤️ 1000いいね獲得')
  if (stats.totalViews >= 10000) badges.push('👁️ 10000ビュー達成')

  // アクティブバッジ
  if (stats.recentPostCount >= 10) badges.push('🔥 今月のアクティブライター')

  // 多様性バッジ
  if (stats.uniqueTagCount >= 20) badges.push('🌈 タグマスター')

  // 品質バッジ
  if (stats.averagePostLength >= 1000) badges.push('📚 長文ライター')

  return badges
}
