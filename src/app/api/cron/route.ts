// 参考：https://vercel.com/docs/cron-jobs/quickstart
// 毎分実行 * * * * *
// 毎時実行 0 * * * *
// 毎日実行 0 0 * * *
// 注意：productionのみ有効&UTC時間
//
// セキュリティ:
// Vercel Cron は Authorization: Bearer ${CRON_SECRET} を自動付与する。
// 第三者からの直接アクセスを防ぐため必ず検証する。
export async function GET(req: Request) {
  const auth = req.headers.get('authorization')
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 })
  }

  console.log('Cron job executed', new Date())

  const result = await fetch(
    'http://worldtimeapi.org/api/timezone/America/Chicago',
    {
      cache: 'no-store'
    }
  )
  const data = await result.json()

  return Response.json({ datetime: data.datetime })
}
