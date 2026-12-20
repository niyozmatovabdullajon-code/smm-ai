import { after } from 'next/server'
import { autoReply } from '@/lib/seller-send'
import { db } from '@/lib/database'
import { accounts, events, validSignature } from '@/lib/instagram'
export function GET(req: Request) {
  const q = new URL(req.url).searchParams
  return process.env.IG_VERIFY_TOKEN &&
    q.get('hub.mode') === 'subscribe' &&
    q.get('hub.verify_token') === process.env.IG_VERIFY_TOKEN
    ? new Response(q.get('hub.challenge'))
    : new Response(null, { status: 403 })
}
export async function POST(req: Request) {
  const bytes = new Uint8Array(await req.arrayBuffer())
  if (bytes.length > 2000000) return new Response(null, { status: 413 })
  if (!validSignature(bytes, req.headers.get('x-hub-signature-256') || '', process.env.IG_APP_SECRET || ''))
    return new Response(null, { status: 403 })
  const configured = accounts()
  const rows = events(
    JSON.parse(new TextDecoder().decode(bytes)),
    configured.map((a) => a.id),
  )
  if (rows.length) {
    const pending = await db().begin(async (sql) => {
      const pending = []
      for (const r of rows) {
        await sql`insert into smm_lead(account,person,name) values(${r.account},${r.person},${r.name}) on conflict(account,person) do update set name=case when excluded.name=excluded.person then smm_lead.name else excluded.name end`
        const inserted =
          await sql`insert into smm_inbox ${sql(r, 'account', 'event', 'person', 'source', 'body', 'keyword')} on conflict do nothing returning event`
        if (inserted.length && r.source === 'Direct') pending.push(r)
      }
      return pending
    })
    if (pending.length)
      after(async () => {
        for (const row of pending) {
          const target = configured.find((a) => a.id === row.account)
          if (target)
            await autoReply(target, row.event).catch(() => console.error('Direct auto-reply unavailable'))
        }
      })
  }
  return new Response('OK')
}
