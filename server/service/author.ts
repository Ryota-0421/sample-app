import { userRepository } from '../repository/user'
import { tagRepository } from '../repository/tag'
import {
  calculateAuthorScore,
  getAuthorLevel,
  sortAuthorRanking,
  getAuthorBadges,
  type AuthorStats
} from '../../core/author'
import { NotFoundError, ValidationError } from '../lib/errors'

/**
 * 著者サービス
 * 著者に関する複雑なビジネスロジックを処理
 */
export const authorService = {
  /**
   * 著者の統計情報を集計
   */
  async aggregateAuthorStats(userId: string): Promise<AuthorStats> {
    if (!userId) throw new ValidationError('ユーザーIDが必要です')

    const stats = await userRepository.getUserPostStats(userId)
    if (!stats) throw new NotFoundError('ユーザー')

    return stats
  },

  /**
   * 全著者の統計情報を集計してランキングデータを生成
   */
  async generateAuthorRanking(params: {
    limit: number
    sortBy: 'score' | 'posts' | 'recent' | 'engagement'
  }) {
    if (params.limit < 1 || params.limit > 100) {
      throw new ValidationError('制限値は1から100の間で指定してください')
    }

    // リポジトリから著者データを取得
    const authorsWithPosts = await userRepository.findAuthorsWithPosts()
    if (!authorsWithPosts.length) return []

    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const authorStatsArray: Array<AuthorStats & { score: number }> = []

    // 各著者の統計を計算
    for (const author of authorsWithPosts) {
      const userPosts = author.posts
      if (!userPosts.length) continue

      const recentPosts = userPosts.filter((p) => p.createdAt >= thirtyDaysAgo)
      const uniqueTags = new Set(
        userPosts.flatMap((p) => p.tags.map((t) => t.tagId))
      )

      const stats: AuthorStats = {
        user: {
          id: author.id,
          email: author.email,
          name: author.name,
          role: author.role,
          createdAt: author.createdAt,
          updatedAt: author.updatedAt,
          avatar: '',
          web: ''
        },
        postCount: userPosts.length,
        publishedPostCount: userPosts.filter((p) => p.published).length,
        recentPostCount: recentPosts.length,
        uniqueTagCount: uniqueTags.size,
        averagePostLength:
          userPosts.length > 0
            ? userPosts.reduce((sum, p) => sum + p.content.length, 0) /
              userPosts.length
            : 0,
        // TODO: viewCount, likeCountを追加後に実装
        totalViews: 0,
        totalLikes: 0
      }

      const score = calculateAuthorScore(stats)
      authorStatsArray.push({ ...stats, score })
    }

    // ソートとランク付け
    const rankedAuthors = sortAuthorRanking(authorStatsArray, params.sortBy)

    // 上位のみ返す
    return rankedAuthors.slice(0, params.limit).map((author) => {
      const level = getAuthorLevel(author.score)
      const badges = getAuthorBadges(author)

      return {
        rank: author.rank,
        user: {
          id: author.user.id,
          name: author.user.name,
          email: author.user.email
        },
        score: author.score,
        level: level.level,
        levelTitle: level.title,
        nextLevelScore: level.nextLevelScore,
        stats: {
          postCount: author.postCount,
          publishedPostCount: author.publishedPostCount,
          totalViews: author.totalViews,
          totalLikes: author.totalLikes,
          uniqueTagCount: author.uniqueTagCount,
          recentPostCount: author.recentPostCount,
          averagePostLength: Math.round(author.averagePostLength)
        },
        badges
      }
    })
  },

  /**
   * 特定の著者の詳細情報を取得
   */
  async getAuthorDetails(userId: string) {
    if (!userId) throw new ValidationError('ユーザーIDが必要です')

    const stats = await this.aggregateAuthorStats(userId)
    const score = calculateAuthorScore(stats)
    const level = getAuthorLevel(score)
    const badges = getAuthorBadges(stats)

    // 専門分野の判定（タグ使用頻度から）
    let specialties: string[] = []
    try {
      const tagUsage = await tagRepository.getTagUsageByAuthor(userId, 5)
      specialties = tagUsage
        .slice(0, 3)
        .filter((usage) => usage.count >= 3)
        .map((usage) => usage.tag.name)
        .filter(Boolean)
    } catch {
      // タグ情報の取得失敗は無視
    }

    return {
      user: {
        id: stats.user.id,
        name: stats.user.name,
        email: stats.user.email
      },
      score,
      level: level.level,
      levelTitle: level.title,
      nextLevelScore: level.nextLevelScore,
      stats: {
        postCount: stats.postCount,
        publishedPostCount: stats.publishedPostCount,
        totalViews: stats.totalViews,
        totalLikes: stats.totalLikes,
        uniqueTagCount: stats.uniqueTagCount,
        recentPostCount: stats.recentPostCount,
        averagePostLength: Math.round(stats.averagePostLength)
      },
      badges,
      specialties
    }
  }
}
