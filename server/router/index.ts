import { router } from '~/lib/trpc/trpc'
import { publicProcedure } from '../middleware'
import { authRouter } from './auth'
import { postRouter } from './post'
import { userRouter } from './user'
import { tagRouter } from './tag'
import { errorTestRouter } from './dev/errorTest'
import { authorRouter } from './author'
import { imageRouter } from './dev/supabaseImage'
import { chatRouter } from './dev/chat'
import { vercelBlobImageRouter } from './dev/vercelBlobImage'
import { emailRouter } from './dev/email'
import { locationRouter } from './location'

/**
 * このファイルは、ルーターを定義するためのファイルです。
 * ルーターは、クライアントからのリクエストを受け取り、
 * リクエストに応じた処理を行います。
 * v11のドキュメントを参照してください。
 * https://trpc.io/docs/v11/
 *
 * セキュリティ: devRouter 配下は devProcedure 経由で本番では NOT_FOUND を返す。
 * 型を保持したまま本番アクセスを遮断する。
 * */
const devRouter = router({
  image: imageRouter,
  chat: chatRouter,
  vercelBlobImage: vercelBlobImageRouter,
  errorTest: errorTestRouter,
  email: emailRouter
})

export const appRouter = router({
  hello: publicProcedure.query(() => ({ msg: 'Hello World' })),
  auth: authRouter,
  user: userRouter,
  post: postRouter,
  tag: tagRouter,
  author: authorRouter,
  location: locationRouter,
  dev: devRouter
})

// AppRouter型を明示的にエクスポート
export type AppRouter = typeof appRouter

// 型推論用のヘルパー型をエクスポート
export type AppRouterCaller = ReturnType<typeof appRouter.createCaller>
