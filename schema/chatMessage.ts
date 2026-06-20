import { z } from 'zod'

export const chatMessageSchema = z.object({
  userName: z
    .string()
    .min(1, 'ユーザー名は必須です')
    .max(50, 'ユーザー名は50文字以内で入力してください'),
  message: z
    .string()
    .min(1, 'メッセージは必須です')
    .max(1000, 'メッセージは1000文字以内で入力してください')
})

export const chatMessageListInputSchema = z
  .object({
    limit: z.number().min(1).max(100).default(50)
  })
  .optional()

export const chatMessageLatestInputSchema = z.object({
  lastMessageId: z.string().optional()
})

export type ChatMessageInput = z.infer<typeof chatMessageSchema>
export type ChatMessageListInput = z.infer<typeof chatMessageListInputSchema>
export type ChatMessageLatestInput = z.infer<
  typeof chatMessageLatestInputSchema
>
