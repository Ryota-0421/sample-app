import type { AuthUser } from '~/lib/auth'
import type { TRPCLink } from '@trpc/client'
import { type AnyRouter, initTRPC } from '@trpc/server'
import superjson from 'superjson'
import { ZodError } from 'zod'

export type MyContext = {
  req?: Request
  links?: TRPCLink<AnyRouter>[]
  authUser?: AuthUser
  userId?: string
  supabaseUser?: AuthUser
}

export const t = initTRPC.context<MyContext>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError:
          error.code === 'BAD_REQUEST' && error.cause instanceof ZodError
            ? error.cause.flatten()
            : null,
        // エラーコードを含める（フロントエンドでの判定用）
        code: error.code,
        // 開発環境ではスタックトレースを含める
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      }
    }
  }
})
export const router = t.router
