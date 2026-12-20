import { db } from './database'
import { telegram, unseal } from './telegram'
import type { Row } from 'postgres'

function send(
  token: string,
  chat_id: string,
  text: string,
  buttons: { text: string; url?: string; callback_data?: string }[] = [],
) {
  return telegram(token, 'sendMessage', {
    chat_id,
    text,
    ...(buttons.length ? { reply_markup: { inline_keyboard: buttons.map((b) => [b]) } } : {}),
  })
}
const deep = (name: string, code: string) => 'https://t.me/' + name + '?start=' + code
const date = (value: number) =>
  new Date(value).toLocaleString('uz-UZ', { timeZone: 'Asia/Tashkent' }) + ' (Toshkent)'
const inGroup = (m: Row) =>
  ['member', 'administrator', 'creator'].includes(m.status) ||
  (m.status === 'restricted' && m.is_member === true)
async function material(token: string, person: string, c: Row) {
  const { link } = c.config
  if (c.pdf) {
    const body = new FormData()
    body.set('chat_id', person)
    body.set('caption', c.title)
    body.set('document', new Blob([new Uint8Array(c.pdf)], { type: 'application/pdf' }), 'dars.pdf')
    await telegram(token, 'sendDocument', body)
  }
  if (link) await send(token, person, c.title, [{ text: 'Materialni ochish', url: link }])
}

export async function businessUpdate(bot: Row, data: any) {
  const sql = db(),
    account = bot.account
  const cb = data.callback_query,
    m = cb?.message || data.message
  const member = data.chat_member
  if (member && inGroup(member.new_chat_member) && !inGroup(member.old_chat_member)) {
    const user = member.new_chat_member.user
    const waiting =
      await sql`select g.payload from smm_gate g join smm_campaign c on c.id=g.campaign where c.account=${account} and g.person=${String(user.id)} and g.expires>now() and exists(select 1 from jsonb_array_elements(c.config->'channels') ch where ch->>'chat'=${String(member.chat.id)}) limit 8`
    for (const gate of waiting)
      await businessUpdate(bot, {
        automatic: true,
        message: { chat: { type: 'private', id: user.id }, from: user, text: '/start ' + gate.payload },
      })
    if (!member.invite_link?.invite_link) return true

    const link = member.invite_link.invite_link
    const [a] =
      await sql`select chat,person from smm_vip_access where account=${account} and invite=${link} and chat=${String(member.chat.id)}`
    if (a) {
      const token = unseal(bot.bot_secret, account)
      await telegram(token, 'revokeChatInviteLink', { chat_id: a.chat, invite_link: link })
      await sql`update smm_vip_access set invite=null where account=${account} and invite=${link}`
      if (a.person !== String(user.id)) {
        const [existing] =
          await sql`select person from smm_vip_access where account=${account} and chat=${a.chat} and person=${String(user.id)} and expires>now()`
        if (!existing) {
          const who = { chat_id: a.chat, user_id: user.id }
          await telegram(token, 'banChatMember', who)
          await telegram(token, 'unbanChatMember', { ...who, only_if_banned: true })
        }
        await sql`update smm_dispatch d set done=false,due=now() from smm_vip_access v where d.campaign=v.campaign and d.person=v.person and v.account=${account} and v.chat=${a.chat} and v.person=${a.person} and d.task='invite' and v.expires>now()`
      }
    }
    return true
  }
  const from = cb?.from || m?.from
  if (!from || from.is_bot || m?.chat?.type !== 'private' || from.id !== m.chat.id) return false
  const person = String(from.id),
    text = cb ? cb.data : m.text
  if (typeof text === 'string' && /^\/stop_[0-9a-f-]{36}$/.test(text)) {
    await sql`update smm_dispatch set done=true where person=${person} and campaign in (select id from smm_campaign where account=${account} and id::text=${text.slice(6)} and kind='web')`
    await send(unseal(bot.bot_secret, account), person, 'Eslatmalar bekor qilindi.')
    return true
  }
  const match =
    typeof text === 'string' &&
    text.match(/^(?:\/start |check:)(gift|ref|web|vip|join)_([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})$/)
  if (!match && !m.photo && !m.document && text !== '/ref') return false
  const token = unseal(bot.bot_secret, account)
  if (cb) await telegram(token, 'answerCallbackQuery', { callback_query_id: cb.id }).catch(() => {})
  if (text === '/ref') {
    const refs =
      await sql`select c.title,c.id,p.id pid,p.points from smm_campaign c left join smm_participant p on c.id=p.campaign and p.person=${person} where c.account=${account} and kind='ref' and not c.paused order by c.created desc limit 15`
    await send(
      token,
      person,
      refs.length ? 'Taklif dasturini tanlang.' : 'Hozir faol taklif yo‘q.',
      refs.map((r) => ({
        text: r.title.slice(0, 40) + ' · ' + (r.points || 0) + ' ball',
        url: deep(bot.bot_name, 'ref_' + r.id),
      })),
    )
    return true
  }
  if (!match) {
    const photo = m.photo?.at(-1)?.file_id
    const receipt = photo || (m.document?.mime_type === 'application/pdf' && m.document.file_id)
    if (!receipt || !m.reply_to_message?.message_id) return false
    const [order] =
      await sql`update smm_vip_order o set receipt=${receipt},photo=${!!photo},state='review',event=${m.message_id}
 from smm_campaign c where c.id=o.campaign and c.account=${account} and o.person=${person} and o.prompt=${m.reply_to_message.message_id} and o.state='waiting' returning o.id,c.title`
    if (order) {
      await send(token, person, 'Chek ko‘rib chiqish uchun yuborildi.')
      if (bot.alert_chat)
        await send(
          token,
          bot.alert_chat,
          order.title + ' · ' + person + '\nVIP cheki kabinetda tasdiq kutmoqda.',
        ).catch(() => {})
    }
    return !!order
  }
  const [, kind, id] = match
  const [c] =
    kind === 'join'
      ? await sql`select c.*,p.id inviter,p.person friend from smm_campaign c join smm_participant p on p.campaign=c.id where p.id=${id} and c.account=${account} and kind='ref'`
      : await sql`select * from smm_campaign where account=${account} and kind=${kind} and id=${id}`
  if (!c) {
    await send(token, person, 'Havola topilmadi.')
    return true
  }
  if (c.paused) {
    if (!data.automatic) await send(token, person, 'Ushbu havola vaqtincha yopilgan.')
    return true
  }
  const cfg = c.config
  if (kind === 'vip') {
    const [active] =
      await sql`select v.campaign from smm_vip_access v where v.account=${account} and v.chat=${cfg.chat} and v.person=${person} and v.expires>now()`
    if (active) {
      const current = await telegram(token, 'getChatMember', { chat_id: cfg.chat, user_id: from.id })
      if (!inGroup(current)) {
        await sql`update smm_dispatch set done=false,due=now() where campaign=${active.campaign} and person=${person} and task='invite'`
        await runDispatch(account, person)
        return true
      }
    }
    const prompt = await telegram(token, 'sendMessage', {
      chat_id: person,
      text:
        c.title +
        ' · ' +
        cfg.days +
        ' kun\n' +
        cfg.tariff +
        '\nMavjud chekni shu xabarga javob sifatida rasm yoki PDF qilib yuboring. Maxfiy ma’lumotlarni berkiting.',
      reply_markup: { force_reply: true },
    })
    await sql`insert into smm_vip_order(campaign,person,prompt) values(${id},${person},${prompt.message_id}) on conflict do nothing`
    return true
  }
  if (kind === 'web') {
    if (Date.now() >= cfg.end) {
      await send(token, person, 'Vebinar yakunlangan.')
      return true
    }
    await sql.begin(async (tx) => {
      const [newUser] =
        await tx`insert into smm_participant(campaign,person) values(${id},${person}) on conflict do nothing returning id`
      if (!newUser) return
      const times = [cfg.start - 86400000, cfg.start - 3600000, cfg.start - 900000, cfg.start, cfg.end]
      for (const [index, t] of times.entries())
        if (t > Date.now())
          await tx`insert into smm_dispatch(campaign,person,task,due,deadline) values(${id},${person},${'web' + index},${new Date(t)},${new Date(times[index + 1] || cfg.end + 86400000)})`
    })
    await send(
      token,
      person,
      'Ro‘yxatdan o‘tdingiz. ' +
        c.title +
        '\n' +
        date(cfg.start) +
        '\nEslatmalarni bekor qilish uchun /stop_' +
        id,
      [{ text: 'Vebinarga kirish', url: cfg.link }],
    )
    return true
  }
  const missing = []
  for (const ch of cfg.channels) {
    const status = await telegram(token, 'getChatMember', { chat_id: ch.chat, user_id: from.id }).catch(
      () => null,
    )
    if (!status) {
      await send(token, person, 'A’zolikni tekshirib bo‘lmadi. Keyinroq qayta urinib ko‘ring.')
      return true
    }
    if (!inGroup(status))
      missing.push({ text: 'Kanalga obuna bo‘lish · ' + (missing.length + 1), url: ch.link })
  }
  const social = cfg.instagram ? [{ text: 'Instagram sahifasi', url: cfg.instagram }] : []
  if (missing.length) {
    if (data.automatic) return true
    await sql`insert into smm_gate(campaign,person,payload) values(${c.id},${person},${kind + '_' + id}) on conflict(campaign,person) do update set payload=excluded.payload,expires=excluded.expires`

    await send(token, person, c.title + '\nTelegram kanallariga qo‘shilib, tekshirish tugmasini bosing.', [
      ...missing,
      ...social,
      { text: 'Obuna bo‘ldim, tekshirish', callback_data: 'check:' + kind + '_' + id },
    ])
    return true
  }
  const cleared =
    await sql`delete from smm_gate where campaign=${c.id} and person=${person} returning campaign`
  if (data.automatic && !cleared.length) return true
  const ref = c.friend && c.friend !== person ? c.inviter : null
  const p = await sql.begin(async (tx) => {
    const [fresh] =
      await tx`insert into smm_participant(campaign,person,inviter) values(${c.id},${person},${ref}) on conflict do nothing returning id,points,binding`
    if (fresh && ref) {
      const [inviter] =
        await tx`update smm_participant set points=points+1,coupon=case when points+1=${cfg.goal} then gen_random_uuid() else coupon end where id=${ref} returning points,wallet`
      if (inviter.points === cfg.goal && inviter.wallet && cfg.bonus) {
        const [paid] =
          await tx`update smm_wallet set balance=balance-${cfg.bonus} where owner=${bot.owner} and balance-held>=${cfg.bonus} returning owner`
        if (paid) {
          await tx`update smm_wallet set balance=balance+${cfg.bonus} where owner=${inviter.wallet}`
          await tx`update smm_participant set redeemed=true where id=${ref}`
        }
      }
      if (inviter.points === cfg.goal)
        await tx`insert into smm_dispatch(campaign,person,task,due) values(${c.id},${c.friend},'reward',now()) on conflict do nothing`
    }
    return (
      fresh ||
      (
        await tx`select id,points,coupon,redeemed,binding from smm_participant where campaign=${c.id} and person=${person}`
      )[0]
    )
  })
  if (kind === 'gift') {
    await material(token, person, c)
    if (social.length) await send(token, person, 'Bizni kuzatib boring', social)
  } else {
    if (cfg.bonus && p.binding && !p.coupon && bot.owner) {
      await send(
        token,
        person,
        'Limit avtomatik tushishi uchun Profil → Bonus kodi bo‘limiga maxfiy ulash kodini kiriting. Uni hech kimga bermang.\n' +
          p.binding,
      )
    }
    if (ref) await runDispatch(account, c.friend).catch(() => {})
    await send(
      token,
      person,
      c.title +
        '\n' +
        p.points +
        ' / ' +
        cfg.goal +
        ' ball · ' +
        (cfg.bonus ? cfg.bonus + ' limit' : 'Yopiq material') +
        '\nShaxsiy havolangiz\n' +
        deep(bot.bot_name, 'join_' + p.id) +
        (p.coupon && cfg.bonus && !p.redeemed ? '\nBonus kodi: ' + p.coupon : ''),
      social,
    )
  }
  return true
}

export async function runDispatch(account: string | null = null, person: string | null = null) {
  const sql = db()
  if (!account) await sql`delete from smm_gate where expires<=now()`
  const jobs =
    await sql`select d.id from smm_dispatch d join smm_campaign c on c.id=d.campaign join smm_seller s on s.account=c.account where s.enabled and not done and due<=now() and (${account}::text is null or c.account=${account}) and (${person}::text is null or d.person=${person}) order by due limit 30`
  const until = Date.now() + 24000
  async function work() {
    while (jobs.length && Date.now() < until) {
      const job = jobs.shift()
      if (!job) return
      await sql.begin(async (tx) => {
        const [j] =
          await tx`select d.*,c.config,c.title,c.account,s.bot_secret,s.bot_name,s.alert_chat from smm_dispatch d join smm_campaign c on c.id=d.campaign join smm_seller s on s.account=c.account where d.id=${job.id} and not done and due<=now() and s.enabled for update of d skip locked`
        if (!j) return
        const { config: g, task, person: user } = j
        try {
          const token = unseal(j.bot_secret, j.account)
          if (j.deadline && j.deadline.getTime() <= Date.now()) {
            /* skip stale reminders */
          } else if (task.startsWith('web')) {
            const labels = ['1 kun qoldi', '1 soat qoldi', '15 daqiqa qoldi', 'Boshladik!']
            if (task === 'web4') await send(token, user, g.offer, [{ text: 'To‘lov', url: g.pay }])
            else
              await send(token, user, labels[Number(task[3])] + ' · ' + j.title + '\n' + date(g.start), [
                { text: 'Vebinarga kirish', url: g.link },
              ])
          } else if (task === 'reward') {
            const [p] =
              await tx`select coupon,redeemed,c.title,c.config,c.pdf from smm_participant p join smm_campaign c on c.id=p.campaign where p.person=${user} and c.id=${j.campaign}`
            await material(token, user, p)
            if (g.bonus)
              await send(
                token,
                user,
                p.redeemed
                  ? g.bonus + ' limit kabinetingizga tushdi.'
                  : g.bonus + ' limit yutdingiz! Profil → Bonus kodi\n' + p.coupon,
              )
          } else if (task.startsWith('reject'))
            await send(token, user, j.title + ' · Chek tasdiqlanmadi. Administratorga murojaat qiling.')
          else {
            const [a] =
              await tx`select * from smm_vip_access where account=${j.account} and chat=${g.chat} and person=${user} and campaign=${j.campaign} for update`
            const key = { chat_id: g.chat, user_id: Number(user) }
            if (a && task === 'expire' && a.expires <= new Date()) {
              if (a.stage === 'active') {
                await telegram(token, 'banChatMember', key)
                await tx`update smm_vip_access set stage='banned' where account=${j.account} and chat=${g.chat} and person=${user}`
              }
              await telegram(token, 'unbanChatMember', { ...key, only_if_banned: true })
              await tx`update smm_vip_access set stage='expired',invite=null where account=${j.account} and chat=${g.chat} and person=${user}`
            } else if (a && a.expires > new Date()) {
              if (task === 'warn')
                await send(token, user, j.title + ' · Obuna ' + date(a.expires) + ' da tugaydi.', [
                  { text: 'Uzaytirish', url: deep(j.bot_name, 'vip_' + j.campaign) },
                ])
              if (task === 'invite') {
                const status = await telegram(token, 'getChatMember', key)
                if (inGroup(status))
                  await send(token, user, j.title + ' · Obuna uzaytirildi. ' + date(a.expires))
                else {
                  if (status.status === 'kicked')
                    await telegram(token, 'unbanChatMember', { ...key, only_if_banned: true })
                  if (a.invite)
                    await telegram(token, 'revokeChatInviteLink', {
                      chat_id: g.chat,
                      invite_link: a.invite,
                    }).catch(() => {})
                  const invite = await telegram(token, 'createChatInviteLink', {
                    chat_id: g.chat,
                    member_limit: 1,
                    expire_date: Math.floor(Date.now() / 1000) + 86400,
                  })
                  await tx`update smm_vip_access set invite=${invite.invite_link} where account=${j.account} and chat=${g.chat} and person=${user}`
                  await send(
                    token,
                    user,
                    j.title + ' · Chek tasdiqlandi. Havola 24 soat amal qiladi. Uni ulashmang.',
                    [{ text: 'VIP kanalga kirish', url: invite.invite_link }],
                  )
                }
              }
            }
          }
          await tx`update smm_dispatch set done=true where id=${job.id}`
        } catch {
          await tx`update smm_dispatch set attempts=attempts+1,due=now()+least(3600,30*(attempts+1))*interval '1 second' where id=${job.id}`
        }
      })
    }
  }
  await Promise.all([work(), work()])
}
