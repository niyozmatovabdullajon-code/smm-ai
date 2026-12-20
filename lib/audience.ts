import { db } from './database'
import { telegram, unseal } from './telegram'

export async function sampleAudience(id: string) {
  const sql = db()
  const [c] = await sql`select * from smm_channel where id=${id}`
  const count = await telegram(unseal(c.secret, [c.owner, c.brand, c.chat].join(':')), 'getChatMemberCount', {
    chat_id: c.chat,
  })
  if (!Number.isSafeInteger(count) || count < 0) throw Error()
  await sql`insert into smm_audience(channel,members) values(${id},${count}) on conflict do nothing`
  return count
}
export async function collectAudience() {
  const rows = await db()`with due as (
 select id from smm_channel where next_sample<=now() order by next_sample limit 6 for update skip locked)
 update smm_channel set next_sample=now()+interval '1 hour' where id in (select id from due) returning id`
  await Promise.allSettled(rows.map((c) => sampleAudience(c.id)))
}

// Optional operator-managed adapter. Only aggregate counts are imported, never Telegram credentials.
export async function importReach() {
  const url = process.env.TG_STATS_URL,
    key = process.env.TG_STATS_KEY
  if (!url?.startsWith('https://') || !key) return
  const sql = db()
  const rows = await sql`select j.id,c.chat,j.message_id from smm_job j join smm_channel c on c.id=j.channel
 where j.state='sent' and coalesce(j.sent_at,j.started)>now()-interval '30 days'
 and (measured_at is null or measured_at<now()-interval '1 hour') order by measured_at asc nulls first,j.id limit 100`
  if (!rows.length) return
  const res = await fetch(url, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ posts: rows }),
  })
  if (!res.ok) return
  const stats = await res.json()
  if (!Array.isArray(stats)) return
  for (const item of stats.slice(0, 100)) {
    if (
      !item ||
      !rows.some((r) => r.id === item.id) ||
      ![item.views, item.forwards, item.joined ?? 0].every((n) => Number.isInteger(n) && n >= 0 && n <= 2147483647)
    )
      continue
    await sql`update smm_job set views=${item.views},forwards=${item.forwards},joined=coalesce(${item.joined ?? null}::int,joined),measured_at=now() where id=${item.id}`
  }
}
