import { router } from '~/lib/trpc/trpc'
import { userRepository } from '../repository/user'
import { userService } from '../service/user'
import { userProcedure, adminProcedure } from '../middleware'
import {
  userCreateSchema,
  userUpdateSchema,
  userUpdateFromNativeSchema,
  userFindSchema,
  userDeleteSelfSchema,
  adminUserDeleteSchema,
  userListSchema
} from '~/schema/user'
import {
  AuthorizationError,
  ValidationError,
  NotFoundError
} from '../lib/errors'
import type { inferProcedureOutput } from '@trpc/server'

const userRoleRouter = router({
  // ユーザー権限のみアクセス可能
  findMyUser: userProcedure.query(async ({ ctx: { userId } }) => {
    const user = await userRepository.findUnique(userId)
    if (!user) {
      throw new NotFoundError('ユーザー')
    }
    return user
  }),

  create: userProcedure
    .input(userCreateSchema.omit({ id: true }))
    .mutation(async ({ input, ctx: { userId } }) => {
      // 認証プロバイダー（supabase）のユーザーIDを指定して作成し、メタデータを同期
      return await userService.createWithSupabaseSync({ id: userId, ...input })
    }),

  update: userProcedure
    .input(userUpdateSchema)
    .mutation(async ({ input, ctx }) => {
      // 所有者チェック: 他ユーザーのプロフィールは更新不可
      if (input.id !== ctx.userId)
        throw new AuthorizationError('他のユーザーは更新できません')
      // ロール変更が含まれているか確認
      if ('role' in input && input.role !== undefined) {
        // 管理者以外はロール変更を禁止
        const currentUser = await userRepository.findUnique(ctx.userId)
        if (!currentUser) throw new NotFoundError('ユーザー')
        if (currentUser.role !== 'ADMIN')
          throw new AuthorizationError('ロールの変更には管理者権限が必要です')
      }
      // ロール更新時はSupabaseと同期
      return await userService.updateWithSupabaseSync({
        id: input.id,
        data: input
      })
    }),

  updateFromNative: userProcedure
    .input(userUpdateFromNativeSchema)
    .mutation(async ({ input, ctx: { userId } }) => {
      // プロフィール更新はSupabase同期不要
      return await userRepository.update({
        id: userId,
        data: {
          name: input.name,
          web: input.web,
          avatar: input.avatar
        }
      })
    }),

  // 自分のアカウントを削除
  deleteSelf: userProcedure
    .input(userDeleteSelfSchema)
    .mutation(async ({ input, ctx }) => {
      // 確認テキストが正しいかチェック（スキーマでも検証済み）
      if (input.confirmText !== 'DELETE')
        throw new ValidationError('確認テキストが正しくありません')
      // Supabaseのユーザーも削除
      return await userService.deleteWithSupabase(ctx.userId)
    })
})

const adminRoleRouter = router({
  // 管理者権限のみアクセス可能
  list: adminProcedure.input(userListSchema).query(async ({ input }) => {
    return await userRepository.findManyWithFilter({
      search: input?.search
    })
  }),

  find: adminProcedure.input(userFindSchema).query(async ({ input }) => {
    const user = await userRepository.findUnique(input)
    if (!user) {
      throw new NotFoundError('ユーザー')
    }
    return user
  }),

  // 管理者が他のユーザーを削除
  deleteUser: adminProcedure
    .input(adminUserDeleteSchema)
    .mutation(async ({ input, ctx }) => {
      // 自分自身は削除できない
      if (input.userId === ctx.userId)
        throw new ValidationError('自分自身は削除できません')
      // Supabaseのユーザーも削除
      return await userService.deleteWithSupabase(input.userId)
    })
})

export const userRouter = router({
  user: userRoleRouter,
  admin: adminRoleRouter
})

// tRPC Output型定義
export type UserFindMyUserOutput = inferProcedureOutput<
  typeof userRouter.user.findMyUser
>
export type UserListOutput = inferProcedureOutput<typeof userRouter.admin.list>
export type UserListItem = UserListOutput[number]
