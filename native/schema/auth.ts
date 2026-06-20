import { z } from 'zod'

// サインインスキーマ
export const signInSchema = z.object({
  email: z
    .string()
    .email('正しいメールアドレスを入力してください')
    .min(1, 'メールアドレスは必須です'),
  password: z.string().min(6, 'パスワードは6文字以上で入力してください'),
  rememberMe: z.boolean().optional()
})

export type SignInSchema = z.infer<typeof signInSchema>

// サインアップスキーマ
export const signUpSchema = z.object({
  name: z.string().min(1, '名前は必須です'),
  email: z
    .string()
    .email('正しいメールアドレスを入力してください')
    .min(1, 'メールアドレスは必須です'),
  password: z.string().min(8, 'パスワードは8文字以上で入力してください')
})

export type SignUpSchema = z.infer<typeof signUpSchema>
