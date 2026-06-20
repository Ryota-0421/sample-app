import { z } from 'zod'

// 投稿作成スキーマ（詳細なバリデーション付き）
export const postCreateSchema = z.object({
  title: z
    .string()
    .min(1, 'タイトルは必須です')
    .max(100, 'タイトルは100文字以内で入力してください')
    .trim(),
  content: z
    .string()
    .min(1, '内容は必須です')
    .max(10000, '内容は10000文字以内で入力してください')
    .trim(),
  published: z.boolean().optional(),
  tagIds: z.array(z.string().cuid('正しいタグIDを指定してください')).optional()
})
export type PostCreateSchema = z.infer<typeof postCreateSchema>

// 投稿更新スキーマ（部分更新対応）
export const postUpdateSchema = z.object({
  id: z.string().cuid('正しいIDを指定してください'),
  title: z
    .string()
    .min(1, 'タイトルは必須です')
    .max(100, 'タイトルは100文字以内で入力してください')
    .trim()
    .optional(),
  content: z
    .string()
    .min(1, '内容は必須です')
    .max(10000, '内容は10000文字以内で入力してください')
    .trim()
    .optional(),
  published: z.boolean().optional(),
  tagIds: z.array(z.string().cuid('正しいタグIDを指定してください')).optional()
})
export type PostUpdateSchema = z.infer<typeof postUpdateSchema>

// 投稿削除スキーマ
export const postDeleteSchema = z.string().cuid('正しいIDを指定してください')
export type PostDeleteSchema = z.infer<typeof postDeleteSchema>

// 投稿検索スキーマ
export const postFindSchema = z.string().cuid('正しいIDを指定してください')
export type PostFindSchema = z.infer<typeof postFindSchema>

// 公開フィード取得スキーマ
export const postPublicFeedSchema = z.object({
  page: z.number().int().positive().default(1),
  pageSize: z.number().int().positive().max(100).default(20),
  search: z.string().trim().optional(),
  authorId: z.string().optional()
})
export type PostPublicFeedSchema = z.infer<typeof postPublicFeedSchema>

// 自分の投稿一覧取得スキーマ
export const postMyListSchema = z
  .object({
    search: z.string().trim().optional(),
    sortField: z.enum(['title', 'createdAt', 'updatedAt']).optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
    page: z.number().int().positive().default(1),
    pageSize: z.number().int().positive().max(100).default(10),
    published: z.boolean().optional()
  })
  .optional()
export type PostMyListSchema = z.infer<typeof postMyListSchema>

// 公開状態切り替えスキーマ
export const postTogglePublishSchema = z.object({
  id: z.string().cuid('正しいIDを指定してください')
})
export type PostTogglePublishSchema = z.infer<typeof postTogglePublishSchema>

// 管理者用：全投稿一覧取得スキーマ
export const postListAllForAdminSchema = z
  .object({
    search: z.string().trim().optional(),
    sortField: z.enum(['title', 'author', 'createdAt', 'updatedAt']).optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
    page: z.number().int().positive().default(1),
    pageSize: z.number().int().positive().max(100).default(10)
  })
  .optional()
export type PostListAllForAdminSchema = z.infer<
  typeof postListAllForAdminSchema
>
