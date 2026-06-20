import { NextResponse } from 'next/server'
import { renderTrpcPanel } from 'trpc-ui'
import { appRouter } from '~/server/router'
import { isProd, isLocal } from '~/util/env'

export async function GET() {
  if (!isLocal || isProd) return new NextResponse('Not Found', { status: 404 })

  return new NextResponse(
    renderTrpcPanel(appRouter, {
      url: '/api/trpc',
      transformer: 'superjson'
    }),
    {
      status: 200,
      headers: [['Content-Type', 'text/html'] as [string, string]]
    }
  )
}
