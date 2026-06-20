import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { isLocal } from '~/util/env'
import {
  metricsMiddleware,
  errorMapperMiddleware,
  guardrailsMiddleware,
  paginationMiddleware,
  optimisticLockMiddleware
} from './middleware'
import { pool } from './pgPool'

type MiddlewareParams = {
  operation: string
  model?: string
  args: unknown
  query: (args: unknown) => Promise<unknown>
}

type Middleware = (params: MiddlewareParams) => Promise<unknown>

// サーバーレス環境でのSingletonパターン実装
// globalThisにPrismaクライアントを保存して再利用
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
  prismaExtended: ReturnType<typeof createExtendedPrisma> | undefined
}

// PostgreSQLアダプターの初期化
const adapter = new PrismaPg(pool)

const createPrismaClient = () => {
  if (isLocal) {
    return new PrismaClient({
      adapter,
      log: [
        { emit: 'event', level: 'query' },
        { emit: 'event', level: 'info' },
        { emit: 'event', level: 'warn' },
        { emit: 'event', level: 'error' }
      ]
    })
  }
  return new PrismaClient({ adapter })
}

// Middleware登録
const middlewares: Middleware[] = []

function registerMiddlewares() {
  middlewares.push(metricsMiddleware)
  middlewares.push(errorMapperMiddleware)
  middlewares.push(guardrailsMiddleware)
  middlewares.push(paginationMiddleware)
  middlewares.push(optimisticLockMiddleware)
  // middlewares.push(cryptoMiddleware) // 必要に応じて有効化
}

registerMiddlewares()

// Prisma Clientを拡張してMiddlewareを適用する関数
const createExtendedPrisma = (basePrisma: PrismaClient) => {
  return basePrisma.$extends({
    query: {
      async $allOperations(params: MiddlewareParams) {
        let next = async (args: unknown) => params.query(args)

        // Middlewareを逆順に適用（最後に登録したものが最初に実行される）
        for (let i = middlewares.length - 1; i >= 0; i--) {
          const middleware = middlewares[i]
          const prevNext = next
          next = async (args: unknown) =>
            middleware({
              operation: params.operation,
              model: params.model,
              args,
              query: prevNext
            })
        }

        return await next(params.args)
      }
    }
  })
}

// Singletonパターン: 既存のインスタンスがあれば再利用、なければ新規作成
const basePrisma = globalForPrisma.prisma ?? createPrismaClient()

if (!globalForPrisma.prisma) {
  globalForPrisma.prisma = basePrisma
}

// 拡張されたPrismaクライアントもSingletonとして管理
const prismaExtended =
  globalForPrisma.prismaExtended ?? createExtendedPrisma(basePrisma)

if (!globalForPrisma.prismaExtended) {
  globalForPrisma.prismaExtended = prismaExtended
}

export const prisma = prismaExtended

// グレースフルシャットダウン（開発環境のみ）
if (isLocal) {
  process.on('beforeExit', async () => {
    await basePrisma.$disconnect()
  })
}
