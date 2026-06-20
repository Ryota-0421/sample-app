import { TRPCError } from '@trpc/server'

export function trpcInternalError(
  error: unknown,
  fallbackMessage: string
): TRPCError {
  return new TRPCError({
    code: 'INTERNAL_SERVER_ERROR',
    message: error instanceof Error ? error.message : fallbackMessage,
    cause: error
  })
}
