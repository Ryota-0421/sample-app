import { NextResponse } from 'next/server'
import { prisma } from '~/prisma/prismaClient'

// Ensure the health check is never cached
export const dynamic = 'force-dynamic'

const DB_TIMEOUT_MS = 5000

type DatabaseCheck =
  | { status: 'healthy'; latencyMs: number }
  | { status: 'unhealthy'; error: string }

const checkDatabase = async (): Promise<DatabaseCheck> => {
  const start = performance.now()

  // Reject if the DB query does not resolve within the timeout window
  const timeout = new Promise<never>((_, reject) => {
    setTimeout(
      () => reject(new Error('Database check timed out')),
      DB_TIMEOUT_MS
    )
  })

  try {
    await Promise.race([prisma.$queryRaw`SELECT 1`, timeout])

    return {
      status: 'healthy',
      latencyMs: Math.round(performance.now() - start)
    }
  } catch (error) {
    // Avoid leaking connection strings or other sensitive details
    return {
      status: 'unhealthy',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function GET() {
  const timestamp = new Date().toISOString()
  const database = await checkDatabase()
  const isHealthy = database.status === 'healthy'

  return NextResponse.json(
    {
      status: isHealthy ? 'healthy' : 'unhealthy',
      timestamp,
      service: 'nextjs-app',
      environment: process.env.NODE_ENV || 'development',
      checks: { database }
    },
    { status: isHealthy ? 200 : 503 }
  )
}
