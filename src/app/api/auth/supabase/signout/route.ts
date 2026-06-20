import { type NextRequest, NextResponse } from 'next/server'
import { signOutServer } from '~/lib/auth'

export async function POST(_req: NextRequest) {
  // 抽象化層を使用してサインアウト
  await signOutServer()

  return NextResponse.json({ message: 'サインアウトしました' }, { status: 200 })
}
