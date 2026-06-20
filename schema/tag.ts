import { z } from 'zod'
import type { Prisma } from '@prisma/client'

// タグ作成スキーマ（管理者のみ）
export const tagCreateSchema = z.object({
  name: z
    .string()
    .min(1, 'タグ名は必須です')
    .max(30, 'タグ名は30文字以内で入力してください')
    .trim(),
  slug: z
    .string()
    .min(1, 'スラッグは必須です')
    .max(30, 'スラッグは30文字以内で入力してください')
    .regex(/^[a-z0-9-]+$/, 'スラッグは小文字英数字とハイフンのみ使用できます')
    .trim(),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, '色はHEX形式（#RRGGBB）で入力してください')
    .default('#000000')
}) satisfies z.ZodType<Omit<Prisma.TagCreateInput, 'posts'>>
export type TagCreateSchema = z.infer<typeof tagCreateSchema>

// タグ更新スキーマ（管理者のみ）
export const tagUpdateSchema = z.object({
  id: z.string().cuid('正しいIDを指定してください'),
  name: z
    .string()
    .min(1, 'タグ名は必須です')
    .max(30, 'タグ名は30文字以内で入力してください')
    .trim()
    .optional(),
  slug: z
    .string()
    .min(1, 'スラッグは必須です')
    .max(30, 'スラッグは30文字以内で入力してください')
    .regex(/^[a-z0-9-]+$/, 'スラッグは小文字英数字とハイフンのみ使用できます')
    .trim()
    .optional(),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, '色はHEX形式（#RRGGBB）で入力してください')
    .optional()
}) satisfies z.ZodType<Omit<Prisma.TagUpdateInput, 'posts'> & { id: string }>
export type TagUpdateSchema = z.infer<typeof tagUpdateSchema>

// タグ削除スキーマ
export const tagDeleteSchema = z.string().cuid('正しいIDを指定してください')
export type TagDeleteSchema = z.infer<typeof tagDeleteSchema>

// タグ検索スキーマ
export const tagFindSchema = z.string().cuid('正しいIDを指定してください')
export type TagFindSchema = z.infer<typeof tagFindSchema>

// タグIDリストスキーマ（投稿作成・更新時に使用）
export const tagIdsSchema = z.array(
  z.string().cuid('正しいタグIDを指定してください')
)
export type TagIdsSchema = z.infer<typeof tagIdsSchema>
