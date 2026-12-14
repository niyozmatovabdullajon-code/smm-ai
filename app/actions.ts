'use server'

import { createHash, timingSafeEqual } from 'node:crypto'

const digest = (value: string) => createHash('sha256').update(value).digest()

export async function verifyAdminPin(pin: string): Promise<{ ok: boolean; error?: string }> {
  const expected = process.env.ADMIN_PIN
  if (!expected) return { ok: false, error: 'Admin PIN sozlanmagan (ADMIN_PIN).' }
  if (typeof pin !== 'string' || !/^\d{4,12}$/.test(pin)) return { ok: false, error: 'PIN noto‘g‘ri formatda.' }

  const ok = timingSafeEqual(digest(pin), digest(expected))
  return ok ? { ok: true } : { ok: false, error: 'PIN noto‘g‘ri.' }
}
