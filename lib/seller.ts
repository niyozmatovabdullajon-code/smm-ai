import { z } from 'zod'

export const templates = z.object({
  greeting: z.string().trim().min(1).max(850),
  price: z.string().trim().min(1).max(850),
  address: z.string().trim().min(1).max(850),
  course: z.string().trim().min(1).max(850),
  contact: z.string().trim().min(1).max(850),
  other: z.string().trim().min(1).max(850),
})
export type Templates = z.infer<typeof templates>
export const titles: Record<keyof Templates, string> = {
  greeting: 'Salom va /start',
  price: 'Narx, qancha',
  address: 'Manzil, qayerda',
  course: 'Kurs va +',
  contact: 'Telefon, aloqa',
  other: 'Boshqa savollar',
}
export const defaults: Templates = {
  greeting: 'Assalomu alaykum! Narx, manzil yoki kurs haqida so‘rashingiz mumkin. Sizga qanday yordam beray?',
  price: 'Qaysi mahsulot yoki xizmat narxi bilan qiziqyapsiz?',
  address: 'Qaysi shahar yoki filial manzili kerak?',
  course: 'Qaysi kursga yozilmoqchisiz?',
  contact: 'Bog‘lanmoqchi bo‘lgan bo‘limingizni yozing.',
  other: 'Xabaringizni oldik. Narx, manzil, kurs yoki aloqa haqida so‘rashingiz mumkin.',
}
export function answer(text: string, replies: Templates) {
  const q = text.trim().toLowerCase()
  if (/nar[xh]|qancha|nech(a|chi) pul|baho|summa|нарх|қанча|цена|сколько/.test(q)) return replies.price
  if (/manzil|adres|qayer|qaer|lokatsiya|joylash|манзил|қаер|адрес|где/.test(q)) return replies.address
  if (/telefon|aloqa|raqam|bog[‘’'ʻ]?lan|номер|телефон/.test(q)) return replies.contact
  if (q === '+' || /kurs|yozil|dars|кур[сc]|дарс/.test(q)) return replies.course
  if (/salom|assalom|^\/start|^hello|салом|ассалом|привет|здравств/.test(q)) return replies.greeting
  return replies.other
}
const update = z.object({
  update_id: z.number().int().nonnegative(),
  message: z.object({
    chat: z.object({ type: z.literal('private'), id: z.number().int().positive() }),
    from: z.object({ id: z.number().int().positive(), is_bot: z.literal(false), first_name: z.string() }),
    text: z.string().trim().min(1),
  }),
})
export function telegramMessage(input: unknown) {
  const d = update.safeParse(input).data
  if (!d || d.message.from.id !== d.message.chat.id) return
  return {
    event: String(d.update_id),
    person: String(d.message.chat.id),
    body: d.message.text.slice(0, 4000),
    name: d.message.from.first_name,
    source: 'Telegram',
  }
}
