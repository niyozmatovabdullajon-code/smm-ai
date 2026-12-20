import { createHmac, timingSafeEqual } from 'node:crypto'
import { z } from 'zod'
export function validSignature(data: Uint8Array, header: string, secret: string) {
  if (!secret || !/^sha256=[0-9a-f]{64}$/.test(header)) return false
  return timingSafeEqual(createHmac('sha256', secret).update(data).digest(), Buffer.from(header.slice(7), 'hex'))
}
export function accounts() {
  return z
    .array(
      z.object({
        id: z.string().regex(/^\d+$/),
        owner: z.string().regex(/^[a-f0-9]{64}$/),
        brand: z.number().int().min(0).max(1),
        token: z.string().min(1),
      }),
    )
    .refine(
      (list) =>
        new Set(list.map((a) => a.id)).size === list.length &&
        new Set(list.map((a) => a.owner + a.brand)).size === list.length,
    )
    .parse(JSON.parse(process.env.IG_ACCOUNTS || '[]'))
}
const person = z.object({ id: z.string().regex(/^\d+$/), username: z.string().optional() })
const message = z.object({
  sender: person,
  message: z.object({ mid: z.string(), text: z.string(), is_echo: z.boolean().optional() }),
})
const comment = z.object({
  field: z.literal('comments'),
  value: z.object({
    id: z.string().regex(/^\d+$/),
    from: person,
    text: z.string(),
    media: z.object({ media_product_type: z.string().optional() }).optional(),
  }),
})
const payload = z.object({
  object: z.literal('instagram'),
  entry: z.array(
    z.object({
      id: z.string(),
      messaging: z.array(z.unknown()).optional(),
      changes: z.array(z.unknown()).optional(),
    }),
  ),
})
export function events(input: unknown, allowed: string[]) {
  const out: {
    account: string
    event: string
    person: string
    name: string
    source: string
    body: string
    keyword: string | null
  }[] = []
  const data = payload.safeParse(input)
  if (!data.success) return out
  for (const entry of data.data.entry) {
    const account = entry.id
    if (!allowed.includes(account)) continue
    function add(event: string, from: z.infer<typeof person>, source: string, body: string) {
      if (from.id === account || !body.trim()) return
      out.push({
        account,
        event,
        person: from.id,
        name: from.username || from.id,
        source,
        body: body.slice(0, 4000),
        keyword: body.toLowerCase().match(/narx|manzil|\+|qancha|kurs/)?.[0] ?? null,
      })
    }
    for (const change of entry.changes || []) {
      const v = comment.safeParse(change).data?.value
      if (v) add(v.id, v.from, v.media?.media_product_type === 'REELS' ? 'Reels' : 'Post', v.text)
    }
    for (const m of entry.messaging || []) {
      const v = message.safeParse(m).data
      if (v && !v.message.is_echo) add(v.message.mid, v.sender, 'Direct', v.message.text)
    }
  }
  return out
}
