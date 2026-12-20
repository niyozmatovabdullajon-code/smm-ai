'use server'

import { z } from 'zod'
import { db, ownerId } from '@/lib/database'
import { deliver } from '@/lib/delivery'
import { parsePost, scheduleTime, seal, telegram, unseal, UserError, verifyChannel } from '@/lib/telegram'

const slot = z.number().int().min(0).max(1)
const plans = ['month', 'quarter', 'forever'] as const
const personId = z
  .string()
  .regex(/^[1-9]\d{0,15}$/)
  .refine((v) => Number.isSafeInteger(Number(v)))

export async function wallet(brand: number) {
  if (!process.env.DATABASE_URL) return null
  const owner = await ownerId()
  const [row] =
    await db()`select balance,case when expires>now() then plan else 'start' end plan, exists(select 1 from smm_channel where owner=${owner} and brand=${slot.parse(brand)}) as connected
    from smm_wallet where owner=${owner}`
  return {plan:row.plan as import('@/lib/smm-data').PlanId, balance: Number(row.balance), connected: Boolean(row.connected) }
}

type Channel = { id: string; title: string; chat: string; seller: boolean; prices: Record<string, number> | null }
type Job = { id: string; channel: string; title: string; state: string; due: Date; message_id: string | null }
type Pass = {
  channel: string
  person: string
  plan: string
  price: string
  expires: Date | null
  active: boolean
  approved: boolean
  link: string | null
}
export type Dashboard = { channels: Channel[]; jobs: Job[]; passes: Pass[]; balance: number }

export async function telegramPanel(
  brand: number,
  form?: FormData,
): Promise<{ data?: Dashboard; error?: string; notice?: string }> {
  try {
    slot.parse(brand)
    if (!process.env.DATABASE_URL) throw new UserError('Serverda PostgreSQL bazasi sozlanmagan.')
    const owner = await ownerId()
    const sql = db()
    const notice = form ? await mutate(owner, brand, form) : undefined
    const channels = await sql<
      Channel[]
    >`select id,title,chat,seller,prices from smm_channel where owner=${owner} and brand=${brand} order by title`
    const jobs = await sql<
      Job[]
    >`select j.id,j.channel,j.title,j.state,j.due,j.message_id from smm_job j join smm_channel c on c.id=j.channel
      where c.owner=${owner} and c.brand=${brand} and j.series is null order by (j.state='queued') desc, j.due desc limit 100`
    const passes = await sql<Pass[]>`select p.channel,p.person,p.plan,p.price,p.expires,p.approved,
      (p.expires is null or p.expires>now()) active,case when p.until_at>now() and not p.approved then link end as link
      from smm_pass p join smm_channel c on c.id=p.channel where c.owner=${owner} and c.brand=${brand} order by person`
    const [w] = await sql`select balance from smm_wallet where owner=${owner}`
    return { data: { channels: [...channels], jobs: [...jobs], passes: [...passes], balance: w.balance }, notice }
  } catch (e) {
    return {
      error:
        e instanceof UserError
          ? e.message
          : e instanceof z.ZodError
            ? 'Maydonlarni tekshiring.'
            : 'Amal tasdiqlanmadi. Navbatni yangilang va server sozlamalarini tekshiring.',
    }
  }
}

async function mutate(owner: string, brand: number, form: FormData) {
  const sql = db()
  const action = form.get('action')
  if (action === 'connect') {
    const token = z
      .string()
      .trim()
      .regex(/^\d{5,16}:[\w-]{25,100}$/)
      .parse(form.get('token'))
    const chat = z
      .string()
      .trim()
      .regex(/^(@[a-zA-Z0-9_]{4,32}|-100\d{5,17})$/)
      .parse(form.get('chat'))
    const c = await verifyChannel(token, chat)
    const secret = seal(token, [owner, brand, c.id].join(':'))
    await sql`insert into smm_channel(id,owner,brand,chat,title,secret,seller)
      values(${crypto.randomUUID()},${owner},${brand},${c.id},${c.title},${secret},${c.seller})
      on conflict(owner,brand,chat) do update set title=excluded.title, secret=excluded.secret,seller=excluded.seller`
    return 'Kanal ulandi'
  }
  const id = z.uuid().parse(form.get('channel'))
  const [c] = await sql`select * from smm_channel where id=${id} and owner=${owner} and brand=${brand}`
  if (!c) throw new UserError('Kanal topilmadi.')
  if (action === 'cancel') {
    const removed =
      await sql`delete from smm_job where channel=${id} and id=${z.uuid().parse(form.get('job'))} and state='queued' and series is null`
    if (!removed.count) throw new UserError('Post allaqachon navbatdan chiqqan.')
    return 'Bekor qilindi'
  }
  if (action === 'schedule' || action === 'send') {
    const post = parsePost(form)
    if (post.kind === 'photo')
      post.image = Buffer.from(await (form.get('image') as File).arrayBuffer()).toString('base64')
    const scheduled = action === 'schedule'
    if (scheduled && !process.env.CRON_SECRET)
      throw new UserError('Avval serverda CRON_SECRET va rejalashtiruvchini sozlang.')
    const at = scheduled ? scheduleTime(z.string().min(1).parse(form.get('at'))) : new Date()
    const job = z.uuid().parse(form.get('job'))
    const result = await sql`insert into smm_job(id,channel,due,title,payload)
      values(${job},${id},${at},${post.text.slice(0, 80) || 'Rasm'},${sql.json(post)})
      on conflict do nothing`
    if (!result.count) return 'Bu so‘rov oldin qabul qilingan.'
    if (scheduled) return 'Navbatga qo‘shildi'
    return (await deliver(job)) ? 'Yuborildi' : 'Navbatdagi holatni tekshiring'
  }
  if (!c.seller) throw new UserError('Yopiq kanal va taklif qilish huquqi kerak.')
  if (action === 'prices') {
    const prices = Object.fromEntries(
      plans.map((p) => [p, z.coerce.number().int().positive().max(1e10).parse(form.get(p))]),
    )
    await sql`update smm_channel set prices=${sql.json(prices)} where id=${id}`
    return 'Narxlar saqlandi'
  }
  const token = unseal(c.secret, [owner, brand, c.chat].join(':'))
  const person = personId.parse(form.get('person'))
  const chat_id = c.chat
  if (action === 'invite') {
    const plan = z.enum(plans).parse(form.get('plan'))
    if (!c.prices || form.get('paid') !== 'on') throw new UserError('Narxlarni saqlang va to‘lovni tasdiqlang.')
    const [current] = await sql`select person from smm_pass where channel=${id} and person=${person}
      and (expires is null or expires>now()) and (approved or until_at>now())`
    if (current) throw new UserError('Bu mijozning obunasi yoki taklifi hali amal qiladi.')
    const chat = await telegram(token, 'getChat', { chat_id })
    if (chat.username || chat.active_usernames?.length) throw new UserError('Kanal yopiq bo‘lishi kerak.')
    const expire = Math.floor(Date.now() / 1000) + 86400
    const { invite_link } = await telegram(token, 'createChatInviteLink', {
      chat_id,
      creates_join_request: true,
      expire_date: expire,
    })
    const link = z
      .string()
      .regex(/^https:\/\/t\.me\//)
      .parse(invite_link)
    const months = { month: 1, quarter: 3, forever: 0 }[plan]
    const [pass] = await sql`insert into smm_pass(channel,person,plan,price,expires,link,until_at)
      values(${id},${person},${plan},${c.prices[plan]},case when ${months}::int>0 then now()+make_interval(months=>${months}) end,${link},to_timestamp(${expire}))
      on conflict(channel,person) do update set plan=excluded.plan,price=excluded.price,
        expires=excluded.expires,link=excluded.link,until_at=excluded.until_at,approved=false
      where smm_pass.expires<=now() or (not smm_pass.approved and smm_pass.until_at<=now()) returning person`
    if (!pass) {
      await telegram(token, 'revokeChatInviteLink', { chat_id, invite_link: link })
      throw new UserError('Bu mijozning obunasi yoki taklifi hali amal qiladi.')
    }
    return 'Taklif tayyor. Mijoz so‘rov yuborgach, kirishni tasdiqlang.'
  }
  if (action === 'approve') {
    const [pass] =
      await sql`select link from smm_pass where channel=${id} and person=${person} and not approved and until_at>now() and (expires is null or expires>now())`
    if (!pass) throw new UserError('Faol taklif topilmadi.')
    await telegram(token, 'approveChatJoinRequest', { chat_id, user_id: Number(person) })
    await sql`update smm_pass set approved=true,link=null where channel=${id} and person=${person}`
    try {
      await telegram(token, 'revokeChatInviteLink', { chat_id, invite_link: pass.link })
    } catch {
      return 'A’zolik tasdiqlandi. Havolani Telegram orqali bekor qiling.'
    }
    return 'A’zolik tasdiqlandi'
  }
  throw new UserError('Amal topilmadi.')
}
