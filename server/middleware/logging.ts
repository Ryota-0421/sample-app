import { t } from '~/lib/trpc/trpc'

export const loggingMiddleware = t.middleware(async ({ path, input, next }) => {
  console.log(`🌐 ${path}`, { input })
  return next()
})
