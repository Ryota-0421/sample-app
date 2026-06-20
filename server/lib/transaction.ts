import { prisma } from '~/prisma/prismaClient'

/**
 * トランザクションクライアントの型定義
 * Prismaのトランザクション内で使用されるクライアントの型
 */
export type PrismaTransactionClient =
  | Parameters<
      Parameters<typeof import('~/prisma/prismaClient').prisma.$transaction>[0]
    >[0]
  | typeof prisma
/**
 * トランザクション実行ヘルパー関数
 * Prismaのトランザクション内でコールバックを実行
 */
export const withTransaction = async <T>(
  callback: (tx: PrismaTransactionClient) => Promise<T>
): Promise<T> => {
  return await prisma.$transaction(callback)
}
