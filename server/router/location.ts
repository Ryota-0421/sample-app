import { z } from 'zod'
import { router } from '~/lib/trpc/trpc'
import { userProcedure, adminProcedure } from '../middleware'
import {
  locationRepository,
  locationSettingsRepository
} from '../repository/location'
import {
  locationCreateSchema,
  locationBatchCreateSchema,
  locationSettingsUpdateSchema,
  locationHistorySchema
} from '~/schema/location'
import type { inferProcedureOutput } from '@trpc/server'

// 位置データ関連
const dataRouter = router({
  // 現在位置を保存
  save: userProcedure
    .input(locationCreateSchema)
    .mutation(async ({ input, ctx }) => {
      return await locationRepository.create({
        userId: ctx.userId,
        latitude: input.latitude,
        longitude: input.longitude,
        altitude: input.altitude,
        accuracy: input.accuracy,
        speed: input.speed,
        heading: input.heading,
        timestamp: input.timestamp
      })
    }),

  // 複数位置情報をバッチ保存
  saveBatch: userProcedure
    .input(locationBatchCreateSchema)
    .mutation(async ({ input, ctx }) => {
      const data = input.locations.map((loc) => ({
        userId: ctx.userId,
        latitude: loc.latitude,
        longitude: loc.longitude,
        altitude: loc.altitude ?? null,
        accuracy: loc.accuracy ?? null,
        speed: loc.speed ?? null,
        heading: loc.heading ?? null,
        timestamp: loc.timestamp
      }))
      return await locationRepository.createMany(data)
    }),

  // 自分の最新位置を取得
  getLatest: userProcedure.query(async ({ ctx }) => {
    return await locationRepository.findLatestByUserId(ctx.userId)
  }),

  // 位置履歴を取得
  getHistory: userProcedure
    .input(locationHistorySchema)
    .query(async ({ input, ctx }) => {
      return await locationRepository.findManyByUserId({
        userId: ctx.userId,
        startDate: input.startDate,
        endDate: input.endDate,
        limit: input.limit
      })
    }),

  // [ADMIN] 位置データがあるユーザー一覧を取得
  // セキュリティ: 機微PII（位置情報）のため管理者のみ
  getUsersWithLocations: adminProcedure.query(async () => {
    return await locationRepository.findUsersWithLocations()
  }),

  // [ADMIN] 指定ユーザーの最新位置を取得
  // セキュリティ: 機微PII（位置情報）のため管理者のみ
  getLatestByUserId: adminProcedure
    .input(z.object({ userId: z.string() }))
    .query(async ({ input }) => {
      return await locationRepository.findLatestByUserId(input.userId)
    }),

  // [ADMIN] 指定ユーザーの位置履歴を取得
  // セキュリティ: 機微PII（位置情報）のため管理者のみ
  getHistoryByUserId: adminProcedure
    .input(
      z.object({
        userId: z.string(),
        startDate: z.coerce.date().optional(),
        endDate: z.coerce.date().optional(),
        limit: z.number().int().positive().max(1000).default(100)
      })
    )
    .query(async ({ input }) => {
      return await locationRepository.findManyByUserId({
        userId: input.userId,
        startDate: input.startDate,
        endDate: input.endDate,
        limit: input.limit
      })
    })
})

// 設定関連
const settingsRouter = router({
  // 設定を取得
  get: userProcedure.query(async ({ ctx }) => {
    return await locationSettingsRepository.findOrCreateByUserId(ctx.userId)
  }),

  // 設定を更新
  update: userProcedure
    .input(locationSettingsUpdateSchema)
    .mutation(async ({ input, ctx }) => {
      return await locationSettingsRepository.update(ctx.userId, input)
    })
})

export const locationRouter = router({
  data: dataRouter,
  settings: settingsRouter
})

// 型エクスポート
export type LocationLatestOutput = inferProcedureOutput<
  typeof locationRouter.data.getLatest
>
export type LocationSettingsOutput = inferProcedureOutput<
  typeof locationRouter.settings.get
>
export type LocationHistoryOutput = inferProcedureOutput<
  typeof locationRouter.data.getHistory
>
