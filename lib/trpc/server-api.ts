import { appRouter } from '~/server/router'
import { getCurrentUser } from '~/lib/auth/server'
import type { MyContext } from '~/lib/trpc/trpc'

export const serverApi = async () => {
  const user = await getCurrentUser()

  const context: MyContext = {
    req: undefined,
    authUser: user,
    supabaseUser: user,
    userId: user?.id
  }

  return appRouter.createCaller(context)
}
