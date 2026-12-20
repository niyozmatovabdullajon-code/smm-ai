import { createHash } from 'node:crypto'
import { db } from '@/lib/database'
import { telegramMessage } from '@/lib/seller'
import { autoReply } from '@/lib/seller-send'

export async function POST(req: Request) {
  const secret = req.headers.get('x-telegram-bot-api-secret-token') || ''
  if (!/^[a-f0-9]{64}$/.test(secret)) return new Response(null, { status: 403 })
  const sql = db()
  const [bot] =
    await sql`select account,owner,brand,enabled from smm_seller where hook_hash=${createHash('sha256').update(secret).digest('hex')} and account like 'tg:%'`
  if (!bot) return new Response(null, { status: 403 })
  if (!bot.enabled) return new Response('OK')
  const message = telegramMessage(await req.json())
  if (message) {
    const { person, name, event, body } = message
    await sql.begin(async (tx) => {
      await tx`insert into smm_lead(account,person,name) values(${bot.account},${person},${name}) on conflict(account,person) do update set name=excluded.name`
      await tx`insert into smm_inbox(account,person,event,source,body) values(${bot.account},${person},${event},'Telegram',${body}) on conflict do nothing`
    })
    await autoReply({ id: bot.account, owner: bot.owner, brand: bot.brand }, event)
  }
  return new Response('OK')
}
