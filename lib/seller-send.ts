import { sellerAnswer } from './ad-sales'
import { db } from './database'
import { answer, templates } from './seller'
import { telegram, unseal, UserError } from './telegram'

export type Target = { id: string; owner: string; brand: number; token?: string }
export async function autoReply(target: Target, event: string) {
  const sql = db()
  const [row] =
    await sql`select i.body,i.person,s.replies,s.bot_secret from smm_inbox i join smm_seller s using(account)
 where i.account=${target.id} and i.event=${event} and i.source in ('Direct','Telegram') and i.state='new'
 and s.enabled and s.owner=${target.owner} and s.brand=${target.brand}`
  if (!row) return
  let reply = answer(row.body, templates.parse(row.replies))
  const claim =
    await sql`update smm_inbox set state='sending',reply=${reply} where account=${target.id} and event=${event} and state='new' returning event`
  if (!claim.length) return
  let state = 'unknown'
  try {
    if (target.id.startsWith('tg:')) {
      reply = await sellerAnswer(target, row.person, row.body, reply).catch(() => reply)
      await sql`update smm_inbox set reply=${reply} where account=${target.id} and event=${event}`
      const token = unseal(row.bot_secret, target.id)
      const sent = await telegram(token, 'sendMessage', { chat_id: row.person, text: reply })
      if (Number.isSafeInteger(sent.message_id) && sent.message_id > 0) state = 'sent'
    } else {
      const v = process.env.IG_GRAPH_VERSION
      if (!v || !/^v\d+\.\d+$/.test(v) || !target.token) {
        state = 'new'
        return
      }
      const res = await fetch('https://graph.instagram.com/' + v + '/' + target.id + '/messages', {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(10000),
        headers: { Authorization: 'Bearer ' + target.token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipient: { id: row.person }, message: { text: reply } }),
      })
      const data = await res.json()
      if (res.ok && data.message_id) state = 'sent'
      else if (res.status >= 400 && res.status < 500 && data.error) state = 'new'
    }
  } catch (err) {
    if (err instanceof UserError) state = 'new'
  } finally {
    await sql`update smm_inbox set state=${state} where account=${target.id} and event=${event} and state='sending'`
  }
}
