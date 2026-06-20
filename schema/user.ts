import { z } from 'zod'
import type { Prisma, Role } from '@prisma/client'

// ロール定義
export const roleSchema = z.enum(['USER', 'ADMIN'] satisfies [Role, ...Role[]])
export type RoleSchema = z.infer<typeof roleSchema>

// ユーザー作成スキーマ（詳細なバリデーション付き）
export const userCreateSchema = z.object({
  id: z.string().min(1, 'IDは必須です'),
  name: z.string().min(1, '名前は必須です').trim(),
  email: z
    .string()
    .email('正しいメールアドレスを入力してください')
    .toLowerCase()
    .trim(),
  role: roleSchema.optional().default('USER'),
  avatar: z
    .string()
    .url('正しいURL形式で入力してください')
    .optional()
    .or(z.literal('')),
  web: z
    .string()
    .url('正しいURL形式で入力してください')
    .optional()
    .or(z.literal(''))
}) satisfies z.ZodType<Prisma.UserCreateInput>
export type UserCreateSchema = z.infer<typeof userCreateSchema>

// ユーザー更新スキーマ（部分更新対応）
export const userUpdateSchema = z.object({
  id: z.string().min(1, 'IDは必須です'),
  name: z.string().min(1, '名前は必須です').trim().optional(),
  email: z
    .string()
    .email('正しいメールアドレスを入力してください')
    .toLowerCase()
    .trim()
    .optional(),
  role: roleSchema.optional(),
  avatar: z
    .string()
    .url('正しいURL形式で入力してください')
    .or(z.literal(''))
    .optional(),
  web: z
    .string()
    .url('正しいURL形式で入力してください')
    .or(z.literal(''))
    .optional()
}) satisfies z.ZodType<Omit<Prisma.UserUpdateInput, 'posts'> & { id: string }>
export type UserUpdateSchema = z.infer<typeof userUpdateSchema>

// ネイティブアプリからのプロフィール更新スキーマ
export const userUpdateFromNativeSchema = z.object({
  name: z
    .string()
    .min(1, '名前は必須です')
    .max(50, '名前は50文字以内で入力してください')
    .trim()
    .regex(
      /^[a-zA-Z0-9ぁ-んァ-ヶー一-龠々\s]+$/,
      '使用できない文字が含まれています'
    ),
  web: z.string().url('正しいURL形式で入力してください').or(z.literal('')),
  avatar: z.string().url('正しいURL形式で入力してください').or(z.literal(''))
})
export type UserUpdateFromNativeSchema = z.infer<
  typeof userUpdateFromNativeSchema
>

// プロフィール編集フォーム用スキーマ
export const profileEditSchema = z.object({
  name: z
    .string()
    .min(1, '名前は必須です')
    .max(100, '名前は100文字以内で入力してください'),
  web: z
    .string()
    .url('有効なURLを入力してください')
    .optional()
    .or(z.literal('')),
  avatar: z
    .string()
    .url('有効なURLを入力してください')
    .optional()
    .or(z.literal(''))
})
export type ProfileEditSchema = z.infer<typeof profileEditSchema>

// ユーザー削除スキーマ
export const userDeleteSchema = z
  .string()
  .min(1, '正しいユーザーIDを指定してください')
export type UserDeleteSchema = z.infer<typeof userDeleteSchema>

// ユーザー検索スキーマ
export const userFindSchema = z
  .string()
  .min(1, '正しいユーザーIDを指定してください')
export type UserFindSchema = z.infer<typeof userFindSchema>

// 自分のアカウント削除確認スキーマ
export const userDeleteSelfSchema = z.object({
  confirmText: z.literal('DELETE', {
    error: '確認テキストが正しくありません'
  })
})
export type UserDeleteSelfSchema = z.infer<typeof userDeleteSelfSchema>

// 管理者によるユーザー削除スキーマ
export const adminUserDeleteSchema = z.object({
  userId: z.string().min(1, 'ユーザーIDは必須です'),
  deleteRelatedData: z.boolean().default(true) // 関連データも削除するか
})
export type AdminUserDeleteSchema = z.infer<typeof adminUserDeleteSchema>

// 管理者用：ユーザー一覧取得スキーマ
export const userListSchema = z
  .object({
    search: z.string().trim().optional()
  })
  .optional()
export type UserListSchema = z.infer<typeof userListSchema>
