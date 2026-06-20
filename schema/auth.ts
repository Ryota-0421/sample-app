import { z } from 'zod'

// 共通のパスワードスキーマ
const passwordSchema = z
  .string()
  .min(8, 'パスワードは8文字以上で入力してください')
  .max(100, 'パスワードは100文字以内で入力してください')

// サインインスキーマ
export const signInSchema = z.object({
  email: z
    .string()
    .min(1, 'メールアドレスは必須です')
    .email('有効なメールアドレスを入力してください')
    .toLowerCase()
    .trim(),
  password: z.string().min(6, 'パスワードは6文字以上で入力してください'),
  rememberMe: z.boolean().optional()
})
export type SignInSchema = z.infer<typeof signInSchema>

// サインアップスキーマ
export const signUpSchema = z.object({
  name: z
    .string()
    .min(1, 'お名前は必須です')
    .max(50, 'お名前は50文字以内で入力してください'),
  email: z
    .string()
    .min(1, 'メールアドレスは必須です')
    .email('有効なメールアドレスを入力してください')
    .toLowerCase()
    .trim(),
  password: passwordSchema
})
export type SignUpSchema = z.infer<typeof signUpSchema>

// パスワードリセットスキーマ
export const passwordResetSchema = z.object({
  email: z
    .string()
    .min(1, 'メールアドレスは必須です')
    .email('正しいメールアドレスを入力してください')
    .toLowerCase()
    .trim()
})
export type PasswordResetSchema = z.infer<typeof passwordResetSchema>

// パスワード変更スキーマ（共通のパスワードスキーマを使用）
export const passwordChangeSchema = z.object({
  password: passwordSchema
})
export type PasswordChangeSchema = z.infer<typeof passwordChangeSchema>

// メールアドレス変更スキーマ
export const emailChangeSchema = z.object({
  email: z
    .string()
    .min(1, 'メールアドレスは必須です')
    .email('正しいメールアドレスを入力してください')
    .toLowerCase()
    .trim()
})
export type EmailChangeSchema = z.infer<typeof emailChangeSchema>
