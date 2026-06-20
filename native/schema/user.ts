import { z } from 'zod'

// プロフィール更新スキーマ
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
