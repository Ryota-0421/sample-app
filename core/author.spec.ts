import { describe, it, expect } from 'bun:test'
import type { User } from '@prisma/client'
import {
  calculateAuthorScore,
  getAuthorLevel,
  calculateGrowthRate,
  getAuthorSpecialties,
  sortAuthorRanking,
  getAuthorBadges,
  type AuthorStats
} from './author'

// テスト用のユーザーデータ
const mockUser: User = {
  id: 'test-user-1',
  name: 'Test Author',
  email: 'test@example.com',
  role: 'USER',
  avatar: '',
  web: '',
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01')
}

describe('calculateAuthorScore', () => {
  it('新規著者のスコアを正しく計算する', () => {
    const stats: AuthorStats = {
      user: mockUser,
      postCount: 0,
      publishedPostCount: 0,
      totalViews: 0,
      totalLikes: 0,
      uniqueTagCount: 0,
      recentPostCount: 0,
      averagePostLength: 0
    }

    const score = calculateAuthorScore(stats)
    expect(score).toBe(0)
  })

  it('アクティブな著者のスコアを正しく計算する', () => {
    const stats: AuthorStats = {
      user: mockUser,
      postCount: 10, // 10 * 10 = 100
      publishedPostCount: 8, // 8 * 15 = 120
      totalViews: 1000, // 1000 * 0.1 = 100
      totalLikes: 50, // 50 * 5 = 250
      uniqueTagCount: 5, // 5 * 5 = 25
      recentPostCount: 3, // 3 * 20 = 60
      averagePostLength: 500 // (500/100) * 2 = 10
    }

    const score = calculateAuthorScore(stats)
    expect(score).toBe(665)
  })

  it('タグの多様性ボーナスが最大50点に制限される', () => {
    const stats: AuthorStats = {
      user: mockUser,
      postCount: 0,
      publishedPostCount: 0,
      totalViews: 0,
      totalLikes: 0,
      uniqueTagCount: 20, // 20 * 5 = 100 → 最大50
      recentPostCount: 0,
      averagePostLength: 0
    }

    const score = calculateAuthorScore(stats)
    expect(score).toBe(50)
  })

  it('記事の充実度ボーナスが最大30点に制限される', () => {
    const stats: AuthorStats = {
      user: mockUser,
      postCount: 0,
      publishedPostCount: 0,
      totalViews: 0,
      totalLikes: 0,
      uniqueTagCount: 0,
      recentPostCount: 0,
      averagePostLength: 5000 // (5000/100) * 2 = 100 → 最大30
    }

    const score = calculateAuthorScore(stats)
    expect(score).toBe(30)
  })
})

describe('getAuthorLevel', () => {
  it('スコア0の場合、レベル1（初心者）を返す', () => {
    const result = getAuthorLevel(0)
    expect(result).toEqual({
      level: 1,
      title: '初心者',
      nextLevelScore: 100
    })
  })

  it('スコア100の場合、レベル2（投稿者）を返す', () => {
    const result = getAuthorLevel(100)
    expect(result).toEqual({
      level: 2,
      title: '投稿者',
      nextLevelScore: 300
    })
  })

  it('スコア1500の場合、レベル6（エキスパート）を返す', () => {
    const result = getAuthorLevel(1500)
    expect(result).toEqual({
      level: 6,
      title: 'エキスパート',
      nextLevelScore: 2000
    })
  })

  it('スコア3000以上の場合、レベル8（レジェンド）を返す', () => {
    const result = getAuthorLevel(3000)
    expect(result).toEqual({
      level: 8,
      title: 'レジェンド',
      nextLevelScore: 999999
    })
  })

  it('境界値のテスト（レベル境界）', () => {
    expect(getAuthorLevel(99).level).toBe(1)
    expect(getAuthorLevel(100).level).toBe(2)
    expect(getAuthorLevel(299).level).toBe(2)
    expect(getAuthorLevel(300).level).toBe(3)
  })
})

describe('calculateGrowthRate', () => {
  it('前月0投稿、今月1投稿の場合、100%を返す', () => {
    const rate = calculateGrowthRate(1, 0)
    expect(rate).toBe(100)
  })

  it('前月0投稿、今月0投稿の場合、0%を返す', () => {
    const rate = calculateGrowthRate(0, 0)
    expect(rate).toBe(0)
  })

  it('前月10投稿、今月20投稿の場合、100%増を返す', () => {
    const rate = calculateGrowthRate(20, 10)
    expect(rate).toBe(100)
  })

  it('前月20投稿、今月10投稿の場合、-50%を返す', () => {
    const rate = calculateGrowthRate(10, 20)
    expect(rate).toBe(-50)
  })

  it('前月と今月が同じ場合、0%を返す', () => {
    const rate = calculateGrowthRate(10, 10)
    expect(rate).toBe(0)
  })
})

describe('sortAuthorRanking', () => {
  const createMockAuthorStats = (
    score: number,
    postCount: number,
    recentPostCount: number,
    totalViews: number,
    totalLikes: number
  ): AuthorStats & { score: number } => ({
    user: { ...mockUser, id: `user-${score}` },
    postCount,
    publishedPostCount: postCount,
    totalViews,
    totalLikes,
    uniqueTagCount: 5,
    recentPostCount,
    averagePostLength: 500,
    score
  })

  const authors = [
    createMockAuthorStats(500, 10, 3, 1000, 50),
    createMockAuthorStats(800, 15, 5, 2000, 100),
    createMockAuthorStats(300, 5, 1, 500, 20),
    createMockAuthorStats(800, 20, 4, 1500, 80) // 同スコア
  ]

  it('スコアでソート（デフォルト）', () => {
    const result = sortAuthorRanking(authors, 'score')
    expect(result[0].score).toBe(800)
    expect(result[0].rank).toBe(1)
    expect(result[1].score).toBe(800)
    expect(result[1].rank).toBe(1) // 同スコアは同順位
    expect(result[2].score).toBe(500)
    expect(result[2].rank).toBe(3)
    expect(result[3].score).toBe(300)
    expect(result[3].rank).toBe(4)
  })

  it('投稿数でソート', () => {
    const result = sortAuthorRanking(authors, 'posts')
    expect(result[0].postCount).toBe(20)
    expect(result[1].postCount).toBe(15)
    expect(result[2].postCount).toBe(10)
    expect(result[3].postCount).toBe(5)
  })

  it('最近の活動でソート', () => {
    const result = sortAuthorRanking(authors, 'recent')
    expect(result[0].recentPostCount).toBe(5)
    expect(result[1].recentPostCount).toBe(4)
    expect(result[2].recentPostCount).toBe(3)
    expect(result[3].recentPostCount).toBe(1)
  })

  it('エンゲージメントでソート', () => {
    const result = sortAuthorRanking(authors, 'engagement')
    // (totalViews + totalLikes * 10)でソート
    // author1: 1000 + 50*10 = 1500
    // author2: 2000 + 100*10 = 3000
    // author3: 500 + 20*10 = 700
    // author4: 1500 + 80*10 = 2300
    expect(result[0].totalLikes).toBe(100) // author2
    expect(result[1].totalLikes).toBe(80) // author4
    expect(result[2].totalLikes).toBe(50) // author1
    expect(result[3].totalLikes).toBe(20) // author3
  })
})

describe('getAuthorBadges', () => {
  it('新規著者はバッジなし', () => {
    const stats: AuthorStats = {
      user: mockUser,
      postCount: 0,
      publishedPostCount: 0,
      totalViews: 0,
      totalLikes: 0,
      uniqueTagCount: 0,
      recentPostCount: 0,
      averagePostLength: 0
    }

    const badges = getAuthorBadges(stats)
    expect(badges).toEqual([])
  })

  it('10投稿達成バッジ', () => {
    const stats: AuthorStats = {
      user: mockUser,
      postCount: 10,
      publishedPostCount: 0,
      totalViews: 0,
      totalLikes: 0,
      uniqueTagCount: 0,
      recentPostCount: 0,
      averagePostLength: 0
    }

    const badges = getAuthorBadges(stats)
    expect(badges).toContain('📝 10投稿達成')
  })

  it('複数バッジの獲得', () => {
    const stats: AuthorStats = {
      user: mockUser,
      postCount: 100,
      publishedPostCount: 80,
      totalViews: 10000,
      totalLikes: 1000,
      uniqueTagCount: 20,
      recentPostCount: 10,
      averagePostLength: 1000
    }

    const badges = getAuthorBadges(stats)
    expect(badges).toContain('💯 100投稿達成')
    expect(badges).toContain('❤️ 1000いいね獲得')
    expect(badges).toContain('👁️ 10000ビュー達成')
    expect(badges).toContain('🔥 今月のアクティブライター')
    expect(badges).toContain('🌈 タグマスター')
    expect(badges).toContain('📚 長文ライター')
  })

  it('階層的なバッジ（高レベルのみ表示）', () => {
    const stats: AuthorStats = {
      user: mockUser,
      postCount: 100,
      publishedPostCount: 0,
      totalViews: 0,
      totalLikes: 0,
      uniqueTagCount: 0,
      recentPostCount: 0,
      averagePostLength: 0
    }

    const badges = getAuthorBadges(stats)
    expect(badges).toContain('💯 100投稿達成')
    expect(badges).not.toContain('🎯 50投稿達成')
    expect(badges).not.toContain('📝 10投稿達成')
  })
})

describe('getAuthorSpecialties', () => {
  it('使用回数3回未満のタグは専門分野に含まれない', () => {
    const tagUsage = [
      {
        tag: {
          id: 'tag_javascript',
          name: 'JavaScript',
          slug: 'js',
          color: 'blue',
          createdAt: new Date(),
          updatedAt: new Date()
        },
        count: 2
      },
      {
        tag: {
          id: 'tag_typescript',
          name: 'TypeScript',
          slug: 'ts',
          color: 'blue',
          createdAt: new Date(),
          updatedAt: new Date()
        },
        count: 1
      }
    ]

    const specialties = getAuthorSpecialties(tagUsage)
    expect(specialties).toEqual([])
  })

  it('上位3つまでの専門分野を返す', () => {
    const tagUsage = [
      {
        tag: {
          id: 'tag_javascript',
          name: 'JavaScript',
          slug: 'js',
          color: 'blue',
          createdAt: new Date(),
          updatedAt: new Date()
        },
        count: 10
      },
      {
        tag: {
          id: 'tag_typescript',
          name: 'TypeScript',
          slug: 'ts',
          color: 'blue',
          createdAt: new Date(),
          updatedAt: new Date()
        },
        count: 8
      },
      {
        tag: {
          id: 'tag_react',
          name: 'React',
          slug: 'react',
          color: 'cyan',
          createdAt: new Date(),
          updatedAt: new Date()
        },
        count: 6
      },
      {
        tag: {
          id: 'tag_node',
          name: 'Node.js',
          slug: 'node',
          color: 'green',
          createdAt: new Date(),
          updatedAt: new Date()
        },
        count: 4
      },
      {
        tag: {
          id: 'tag_css',
          name: 'CSS',
          slug: 'css',
          color: 'pink',
          createdAt: new Date(),
          updatedAt: new Date()
        },
        count: 3
      }
    ]

    const specialties = getAuthorSpecialties(tagUsage)
    expect(specialties).toEqual(['JavaScript', 'TypeScript', 'React'])
  })

  it('3回以上使用したタグのみを専門分野とする', () => {
    const tagUsage = [
      {
        tag: {
          id: 'tag_javascript',
          name: 'JavaScript',
          slug: 'js',
          color: 'blue',
          createdAt: new Date(),
          updatedAt: new Date()
        },
        count: 5
      },
      {
        tag: {
          id: 'tag_typescript',
          name: 'TypeScript',
          slug: 'ts',
          color: 'blue',
          createdAt: new Date(),
          updatedAt: new Date()
        },
        count: 3
      },
      {
        tag: {
          id: 'tag_react',
          name: 'React',
          slug: 'react',
          color: 'cyan',
          createdAt: new Date(),
          updatedAt: new Date()
        },
        count: 2
      }
    ]

    const specialties = getAuthorSpecialties(tagUsage)
    expect(specialties).toEqual(['JavaScript', 'TypeScript'])
  })
})
