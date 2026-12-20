import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { z } from 'zod'

export class UserError extends Error {}

function key() {
  const value = Buffer.from(process.env.BOT_ENCRYPTION_KEY ?? '', 'base64')
  if (value.length !== 32) throw new UserError('Serverda BOT_ENCRYPTION_KEY sozlanmagan.')
  return value
}

export function seal(token: string, context: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key(), iv)
  cipher.setAAD(Buffer.from(context))
  return Buffer.concat([iv, cipher.update(token), cipher.final(), cipher.getAuthTag()]).toString('base64')
}

export function unseal(data: string, context: string) {
  const buf = Buffer.from(data, 'base64')
  const cipher = createDecipheriv('aes-256-gcm', key(), buf.subarray(0, 12))
  cipher.setAAD(Buffer.from(context))
  cipher.setAuthTag(buf.subarray(-16))
  return Buffer.concat([cipher.update(buf.subarray(12, -16)), cipher.final()]).toString()
}

export async function telegram(token: string, method: string, payload: Record<string, unknown> | FormData) {
  const body = payload instanceof FormData ? payload : JSON.stringify(payload)
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
    headers: typeof body === 'string' ? { 'Content-Type': 'application/json' } : undefined,
    body,
  })
  const data = await res.json()
  if (!res.ok || data.ok !== true || !data.result) {
    throw new UserError('Telegram tasdiqlamadi. Bot huquqlari, kanal va kiritilgan ma’lumotlarni tekshiring.')
  }
  return data.result
}

export async function verifyChannel(token: string, chat_id: string) {
  const me = await telegram(token, 'getMe', {})
  const chat = await telegram(token, 'getChat', { chat_id })
  if (!me.is_bot || chat.type !== 'channel' || !Number.isSafeInteger(chat.id))
    throw new UserError('Telegram kanalini tanlang.')
  const member = await telegram(token, 'getChatMember', { chat_id: chat.id, user_id: me.id })
  if (member.status !== 'administrator' || !member.can_post_messages)
    throw new UserError('Botga kanal administratori va post yuborish huquqini bering.')
  return {
    id: String(chat.id),
    title: String(chat.title),
    seller: Boolean(member.can_invite_users && !chat.username && !chat.active_usernames?.length),
  }
}

export const pollSchema = z
  .object({
    kind: z.enum(['quiz', 'poll']),
    text: z.string().trim().min(1).max(300),
    options: z.array(z.string().trim().min(1).max(100)).min(2).max(10),
    correct: z.number().int().min(0),
  })
  .refine((p) => p.kind !== 'quiz' || p.correct < p.options.length)

export type Post =
  | z.infer<typeof pollSchema>
  | { kind: 'text'; text: string }
  | { kind: 'photo'; text: string; image: string; mime: string }

export function parsePost(form: FormData): Post {
  const kind = form.get('kind')
  const text = String(form.get('text') ?? '').trim()
  if (kind === 'photo') {
    const file = form.get('image')
    if (
      !(file instanceof File) ||
      !file.size ||
      file.size > 3_000_000 ||
      !/^image\/(png|jpeg|webp)$/.test(file.type) ||
      text.length > 1024
    )
      throw new UserError('JPG, PNG yoki WebP tanlang. Eng ko‘pi 3 MB va 1024 belgi.')
    return { kind, text, image: '', mime: file.type }
  }
  if (kind === 'text') return { kind, text: z.string().min(1).max(4096).parse(text) }
  return pollSchema.parse({ kind, text, options: form.getAll('option'), correct: Number(form.get('correct') ?? -1) })
}

export function scheduleTime(value: string, now = Date.now()) {
  if (!value) return new Date(now)
  const local = z.iso.datetime({ local: true, precision: -1 }).parse(value)
  if (local.length !== 16) throw new UserError('Toshkent vaqtini kiriting.')
  const at = new Date(local + ':00+05:00')
  if (!(at.getTime() > now)) throw new UserError('Kelajakdagi Toshkent vaqtini tanlang.')
  return at
}

export async function publish(token: string, chat_id: string, post: Post) {
  let result
  if (post.kind === 'text') {
    result = await telegram(token, 'sendMessage', { chat_id, text: post.text })
  } else if (post.kind === 'photo') {
    const body = new FormData()
    body.set('chat_id', chat_id)
    body.set('caption', post.text)
    body.set(
      'photo',
      new Blob([new Uint8Array(Buffer.from(post.image, 'base64'))], { type: post.mime }),
      'post.' + post.mime.split('/')[1],
    )
    result = await telegram(token, 'sendPhoto', body)
  } else {
    result = await telegram(token, 'sendPoll', {
      chat_id,
      question: post.text,
      options: post.options.map((text) => ({ text })),
      type: post.kind === 'quiz' ? 'quiz' : 'regular',
      ...(post.kind === 'quiz' && { correct_option_ids: [post.correct] }),
    })
  }
  if (!Number.isSafeInteger(result.message_id) || result.message_id <= 0) throw new Error('Unconfirmed')
  return Number(result.message_id)
}
