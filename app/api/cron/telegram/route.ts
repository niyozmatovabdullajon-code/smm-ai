import { runDispatch } from '@/lib/business'
import { collectAudience, importReach } from '@/lib/audience'
import { db } from '@/lib/database'
import { deliver, finish } from '@/lib/delivery'

export const maxDuration = 60
export async function GET(request: Request) {
  const key = process.env.CRON_SECRET
  if (!key || request.headers.get('authorization') !== 'Bearer ' + key)
    return new Response(null, { status: 401 })
  const sql = db()
  const stale = await sql`select j.id,c.owner from smm_job j join smm_channel c on c.id=j.channel
    where j.state='sending' and started<now()-interval '5 minutes' limit 20`
  for (const row of stale) await finish(row.id, row.owner, 'unknown', null)
  const jobs =
    await sql`select j.id from smm_job j left join smm_series s on s.id=j.series where j.state='queued' and j.due<=now() and (j.series is null or (not s.paused and s.finished is null)) order by j.due limit 10`
  const [results] = await Promise.all([
    Promise.all(jobs.map((job) => deliver(job.id))),
    collectAudience(),
    runDispatch().catch(() => console.error('Business queue unavailable')),
    importReach().catch(() => console.error('Statistics unavailable')),
  ])
  return Response.json(
    { confirmed: results.filter(Boolean).length },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
