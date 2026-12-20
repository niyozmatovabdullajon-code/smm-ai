import { z } from 'zod'
export const factsSchema = z.object({
  product: z.string().trim().max(3000),
  prices: z.string().trim().max(2500),
  benefits: z.string().trim().max(2000),
  faq: z.string().trim().max(5000),
  payment: z.string().trim().max(1500),
})
export type Facts = z.infer<typeof factsSchema>
export const fields = {
  product: 'Mahsulot, kurs yoki xizmat',
  prices: 'Narxlar va tariflar',
  benefits: 'Afzalliklar',
  faq: 'Savol va javoblar',
  payment: 'To‘lov yo‘riqnomasi',
}
export const quizSchema = z.object({
  text: z.string().trim().min(1).max(12000),
  options: z.array(z.string().trim().min(1).max(3000)).length(4),
  correct: z.number().int().min(0).max(3),
  explanation: z.string().trim().min(1).max(200),
})
export type Quiz = z.infer<typeof quizSchema>
export const batchSchema = z.array(quizSchema).min(1).max(30)
export const categories = ['Foydali qoida', 'Qisqa tahlil', 'Motivatsiya', 'Sotuv'] as const
export type Stat = {
  id: string
  title: string
  category: string
  sent_at: Date
  views: number | null
  forwards: number | null
  joined: number | null
  message_id: string
}
export function ranking(rows: Stat[], metric: 'views' | 'forwards' | 'joined') {
  const groups = new Map<string, { total: number; n: number }>()
  for (const r of rows) {
    const val = r[metric]
    if (val == null) continue
    const hour = (new Date(r.sent_at).getUTCHours() + 5) % 24
    const k = r.category + ' · ' + String(hour).padStart(2, '0') + ':00'
    const group = groups.get(k) ?? { total: 0, n: 0 }
    group.total += val
    group.n++
    groups.set(k, group)
  }
  return [...groups]
    .map(([label, g]) => ({ label, mean: Math.round((g.total / g.n) * 10) / 10, n: g.n }))
    .sort((a, b) => b.mean - a.mean)
}
export function readyToPay(text: string) {
  return (
    /(?:to[‘’'ʻ`]?la(?:yman|moqchi|shga tayyor)|sotib ol(?:aman|moqchi)|xarid qilaman|karta raqam|оплатить|тўлайман)/i.test(
      text,
    ) && !/(emas|mayman|yo[‘’'ʻ`]?q|не хочу)/i.test(text)
  )
}
