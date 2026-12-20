'use server'
import { randomBytes, createHash } from 'node:crypto'
import { z } from 'zod'
import { db, ownerId } from '@/lib/database'
import { accounts } from '@/lib/instagram'
import { seal, unseal, telegram, UserError } from '@/lib/telegram'
import { templates, type Templates } from '@/lib/seller'

type Platform = 'telegram' | 'instagram'
type RecordView = {
  enabled: boolean
  replies: Templates | null
  bot: string
  issue: string
  recent: { name: string; body: string; reply: string | null; state: string }[]
}
const origin = () => {
  const url =
    process.env.APP_URL ||
    process.env.SMM_ORIGIN ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : '')
  if (!/^https:\/\/[\w.-]+\/?$/.test(url))
    throw new UserError('Serverga saytning HTTPS manzilini APP_URL sifatida kiriting.')
  return new URL('/api/telegram/webhook', url).href
}
async function context(platform: Platform, brand: number) {
  z.enum(['telegram', 'instagram']).parse(platform)
  z.number().int().min(0).max(1).parse(brand)
  if (!process.env.DATABASE_URL) throw new UserError('Serverda DATABASE_URL sozlanmagan. Faqat sinov ishlaydi.')
  const owner = await ownerId()
  const ig = platform === 'instagram' ? accounts().find((a) => a.brand === brand && a.owner === owner) : undefined
  const sql = db()
  const [row] =
    platform === 'instagram'
      ? await sql`select * from smm_seller where owner=${owner} and brand=${brand} and account=${ig?.id || ''}`
      : await sql`select * from smm_seller where owner=${owner} and brand=${brand} and account like 'tg:%'`
  return { owner, row, ig, sql }
}
function problem(e: unknown) {
  if (e instanceof UserError) return e.message
  if (e instanceof Error && 'code' in e && e.code === '42P01')
    return 'Bazaga db/telegram.sql, db/studio.sql va db/sellers.sql migratsiyalarini qo‘llang.'
  return 'Ulanish bajarilmadi. Baza, hisob sozlamalari va bot huquqlarini tekshiring.'
}
function instagramIssue(connected: boolean) {
  if (!connected) return 'Shu brend uchun IG_ACCOUNTS sozlanmagan.'
  if (!process.env.IG_APP_SECRET || !process.env.IG_VERIFY_TOKEN)
    return 'IG_APP_SECRET yoki IG_VERIFY_TOKEN yetishmayapti.'
  if (!/^v\d+\.\d+$/.test(process.env.IG_GRAPH_VERSION || '')) return 'IG_GRAPH_VERSION sozlanmagan.'
  return ''
}
export async function sellerStatus(platform: Platform, brand: number): Promise<RecordView> {
  try {
    const { row, ig, sql } = await context(platform, brand)
    let issue = ''
    if (platform === 'instagram') issue = instagramIssue(!!ig)
    else {
      try {
        origin()
        if (Buffer.from(process.env.BOT_ENCRYPTION_KEY || '', 'base64').length !== 32)
          issue = 'Serverda BOT_ENCRYPTION_KEY sozlanmagan.'
      } catch (e) {
        issue = problem(e)
      }
    }
    const recent =
      platform === 'telegram' && row
        ? await sql<
            RecordView['recent']
          >`select name,body,reply,state from smm_inbox join smm_lead using(account,person) where account=${row.account} order by created desc limit 10`
        : []
    return {
      issue,
      enabled: !!row?.enabled,
      bot: row?.bot_name || '',
      replies: row?.replies || null,
      recent: [...recent],
    }
  } catch (e) {
    return { enabled: false, bot: '', replies: null, recent: [], issue: problem(e) }
  }
}
export async function configureSeller(
  platform: Platform,
  brand: number,
  enabled: boolean,
  input: Templates,
  tokenInput: string,
  channel: string,
) {
  try {
    const replies = templates.parse(input)
    z.boolean().parse(enabled)
    const { owner, row, ig, sql } = await context(platform, brand)
    if (!enabled) {
      if (row)
        await sql`update smm_seller set enabled=false where account=${row.account} and owner=${owner} and brand=${brand}`
      return ''
    }
    if (platform === 'instagram') {
      const issue = instagramIssue(!!ig)
      if (!ig || issue) return issue
      const result =
        await sql`insert into smm_seller(account,owner,brand,enabled,replies) values(${ig.id},${owner},${brand},true,${sql.json(replies)})
 on conflict(account) do update set enabled=true,replies=excluded.replies where smm_seller.owner=excluded.owner and smm_seller.brand=excluded.brand returning account`
      if (!result.length) return 'Hisob boshqa brendga bog‘langan.'
      return ''
    }
    const url = origin()
    let token = z.string().trim().max(150).parse(tokenInput)
    if (!token && row) token = unseal(row.bot_secret, row.account)
    if (!token && channel) {
      const [c] =
        await sql`select secret,chat from smm_channel where id=${z.uuid().parse(channel)} and owner=${owner} and brand=${brand}`
      if (c) token = unseal(c.secret, [owner, brand, c.chat].join(':'))
    }
    if (!/^\d{5,16}:[\w-]{25,100}$/.test(token))
      return 'BotFather bergan bot tokenini kiriting yoki ulangan kanalni tanlang.'
    const me = await telegram(token, 'getMe', {})
    if (!me.is_bot || !Number.isSafeInteger(me.id) || !me.username) return 'Telegram bot topilmadi.'
    const account = 'tg:' + me.id
    if (row && row.account !== account) return 'Bu brendga boshqa bot bog‘langan.'
    const info = await telegram(token, 'getWebhookInfo', {})
    if (info.url && info.url !== url)
      return 'Bot boshqa webhook bilan ishlayapti. Sotuvchi uchun alohida bot tanlang.'
    const key = randomBytes(32).toString('hex')
    const hash = createHash('sha256').update(key).digest('hex')
    const secret = seal(token, account)
    await sql.begin(async (tx) => {
      const claimed =
        await tx`insert into smm_seller(account,owner,brand,enabled,replies,bot_name,bot_secret,hook_hash)
 values(${account},${owner},${brand},true,${sql.json(replies)},${me.username},${secret},${hash})
 on conflict(account) do update set enabled=true,replies=excluded.replies,bot_name=excluded.bot_name,bot_secret=excluded.bot_secret,hook_hash=excluded.hook_hash
 where smm_seller.owner=excluded.owner and smm_seller.brand=excluded.brand returning account`
      if (!claimed.length) throw new UserError('Bot boshqa brendga ulangan.')
      await telegram(token, 'setWebhook', {
        url,
        secret_token: key,
        allowed_updates: ['message','callback_query','chat_member'],
        drop_pending_updates: false,
      })
    })
    return ''
  } catch (e) {
    return problem(e)
  }
}
