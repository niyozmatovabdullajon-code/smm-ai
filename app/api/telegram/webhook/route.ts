import { businessUpdate } from '@/lib/business'
import { createHash } from 'node:crypto'
import { db } from '@/lib/database'
import { telegramMessage } from '@/lib/seller'
import { adComment } from '@/lib/ad-sales'
import { telegram, unseal } from '@/lib/telegram'
import { autoReply } from '@/lib/seller-send'

export async function POST(req: Request) {
  const secret = req.headers.get('x-telegram-bot-api-secret-token') || ''
  if (!/^[a-f0-9]{64}$/.test(secret)) return new Response(null, { status: 403 })
  const sql = db()
  const [bot] =
    await sql`select account,owner,brand,enabled,bot_secret,alert_chat,bot_name from smm_seller where hook_hash=${createHash('sha256').update(secret).digest('hex')} and account like 'tg:%'`
  if (!bot) return new Response(null, { status: 403 })
  if (!bot.enabled) return new Response('OK')
  const data = await req.json()
  if (await businessUpdate(bot, data)) return new Response('OK')
  const message = telegramMessage(data)
  if (!message) await adComment(bot.account, data)
  if (message) {
    const { person, name, event, body } = message
    if (body.startsWith('/start owner_')) {
      const [linked] =
        await sql`update smm_seller set alert_chat=${person},alert_code=null,alert_until=null where account=${bot.account} and alert_code=${body.slice(13)} and alert_until>now() returning account`
      if (linked)
        await telegram(unseal(bot.bot_secret, bot.account), 'sendMessage', {
          chat_id: person,
          text: 'SMMchi sotuv bildirishnomalari ulandi.',
        })
      return new Response('OK')
    }
    await sql.begin(async (tx) => {
      await tx`insert into smm_lead(account,person,name) values(${bot.account},${person},${name}) on conflict(account,person) do update set name=excluded.name`
      await tx`insert into smm_inbox(account,person,event,source,body) values(${bot.account},${person},${event},'Telegram',${body}) on conflict do nothing`
    })
    await autoReply({ id: bot.account, owner: bot.owner, brand: bot.brand }, event)
  }
  return new Response('OK')
}
