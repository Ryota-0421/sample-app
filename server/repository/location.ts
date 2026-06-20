import type { Prisma } from '@prisma/client'
import { prisma } from '~/prisma/prismaClient'
import type { PrismaTransactionClient } from '../lib/transaction'
import { withNotFoundHandler } from '../lib/errors'

export const locationRepository = {
  // 位置情報を作成
  async create(
    data: Prisma.LocationCreateInput,
    client: PrismaTransactionClient = prisma
  ) {
    return client.location.create({ data })
  },

  // バッチ作成（複数位置情報を一度に保存）
  async createMany(
    data: Prisma.LocationCreateManyInput[],
    client: PrismaTransactionClient = prisma
  ) {
    return client.location.createMany({ data })
  },

  // ユーザーの最新位置を取得
  async findLatestByUserId(userId: string) {
    return prisma.location.findFirst({
      where: { userId },
      orderBy: { timestamp: 'desc' }
    })
  },

  // ユーザーの位置履歴を取得
  async findManyByUserId(options: {
    userId: string
    startDate?: Date
    endDate?: Date
    limit?: number
  }) {
    const { userId, startDate, endDate, limit = 100 } = options

    const where: Prisma.LocationWhereInput = {
      userId,
      ...(startDate || endDate
        ? {
            timestamp: {
              ...(startDate && { gte: startDate }),
              ...(endDate && { lte: endDate })
            }
          }
        : {})
    }

    return prisma.location.findMany({
      where,
      orderBy: { timestamp: 'desc' },
      take: limit
    })
  },

  // 古い位置データを削除（30日以上前）
  async deleteOldData(daysOld = 30) {
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - daysOld)

    return prisma.location.deleteMany({
      where: { createdAt: { lt: cutoffDate } }
    })
  },

  // [DEV] 位置データがあるユーザー一覧を取得
  async findUsersWithLocations() {
    const result = await prisma.location.groupBy({
      by: ['userId'],
      _count: { id: true },
      _max: { timestamp: true }
    })

    return result.map((r) => ({
      userId: r.userId,
      locationCount: r._count.id,
      lastTimestamp: r._max.timestamp
    }))
  }
}

export const locationSettingsRepository = {
  // 設定を取得または作成
  async findOrCreateByUserId(userId: string) {
    return prisma.locationSettings.upsert({
      where: { userId },
      create: { userId },
      update: {}
    })
  },

  // 設定を更新
  async update(userId: string, data: Prisma.LocationSettingsUpdateInput) {
    const existing = await prisma.locationSettings.findUnique({
      where: { userId }
    })

    if (!existing) {
      // 新規作成時はデフォルト値を使用
      return prisma.locationSettings.create({
        data: {
          userId,
          isEnabled:
            typeof data.isEnabled === 'object' && 'set' in data.isEnabled
              ? data.isEnabled.set
              : false,
          updateInterval:
            typeof data.updateInterval === 'object' &&
            'set' in data.updateInterval
              ? data.updateInterval.set
              : 5000,
          distanceFilter:
            typeof data.distanceFilter === 'object' &&
            'set' in data.distanceFilter
              ? data.distanceFilter.set
              : 10,
          accuracy:
            typeof data.accuracy === 'object' && 'set' in data.accuracy
              ? data.accuracy.set
              : 'balanced'
        }
      })
    }

    return withNotFoundHandler('位置情報設定', () =>
      prisma.locationSettings.update({
        where: { userId },
        data
      })
    )
  }
}
