'use server'
import { createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { db, deviceCookie, ownerId, sessionHash } from '@/lib/database'
import { brandSchema, type Brand } from '@/lib/brand'

function pepper() {
  const secret = process.env.RECOVERY_SECRET
  return secret && secret.length >= 32 ? secret : null
}
const key = (secret: string, value: string) => createHmac('sha256', secret).update(value).digest('hex')
function derive(secret: string, phoneKey: string, pin: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(
      key(secret, 'pin:' + phoneKey + ':' + pin),
      salt,
      32,
      { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 },
      (e, b) => (e ? reject(e) : resolve(b)),
    ),
  )
}
export async function cabinet() {
  const owner = await ownerId()
  const sql = db()
  const [binding] = await sql`select suffix from smm_recovery where owner=${owner}`
  const rows = await sql<
    { slot: number; profile: Brand }[]
  >`select slot,profile from smm_brand where owner=${owner}`
  return {
    storageScope: sessionHash('video:' + owner),
    brands: [...rows],
    suffix: binding?.suffix as string | undefined,
    restored: (await cookies()).has(deviceCookie),
    ready: !!pepper(),
  }
}
export async function saveBrand(slot: number, brand: Brand) {
  if (slot !== 0 && slot !== 1) throw Error()
  const profile = brandSchema.parse(brand)
  const owner = await ownerId()
  const sql = db()
  await sql`insert into smm_brand(owner,slot,profile) values(${owner},${slot},${sql.json(profile)}) on conflict(owner,slot) do update set profile=excluded.profile`
}
async function allowed(bucket: string, limit: number, minutes: number) {
  const [row] =
    await db()`insert into smm_attempt(bucket,attempts,until_at) values(${bucket},1,now()+${minutes}*interval '1 minute')
 on conflict(bucket) do update set
 attempts=case when smm_attempt.until_at<=now() then 1 else smm_attempt.attempts+1 end,
 until_at=case when smm_attempt.until_at<=now() then excluded.until_at else smm_attempt.until_at end returning attempts`
  return row.attempts <= limit
}
export async function accountAction(mode: 'save' | 'restore', phone: string, pin: string) {
  const secret = pepper()
  if (!secret) return 'Tiklash xizmati serverda sozlanmagan.'
  if (typeof phone !== 'string' || typeof pin !== 'string' || phone.length > 24) return 'Ma’lumotlarni tekshiring.'
  const number = phone.replace(/[ ()-]/g, '')
  if (!/^\+998\d{9}$/.test(number) || !/^\d{4}$/.test(pin)) return 'Telefon raqami va 4 xonali PINni tekshiring.'
  const owner = await ownerId()
  const sql = db()
  const phoneKey = key(secret, 'phone:' + number)
  if (!(await allowed('device:' + owner, 15, 15))) return 'Urinishlar ko‘paydi. 15 daqiqadan so‘ng qayta urining.'
  if (mode === 'save') {
    const salt = randomBytes(16).toString('hex')
    const hash = (await derive(secret, phoneKey, pin, salt)).toString('hex')
    const [saved] =
      await sql`insert into smm_recovery(owner,phone_key,suffix,salt,verifier) values(${owner},${phoneKey},${number.slice(-4)},${salt},${hash}) on conflict do nothing returning owner`
    return saved ? '' : 'Hisobni bog‘lab bo‘lmadi. Avval saqlagan bo‘lsangiz, Tiklashni tanlang.'
  }
  if (mode !== 'restore') throw Error()
  if (!(await allowed('short:' + phoneKey, 5, 15)) || !(await allowed('day:' + phoneKey, 15, 1440)))
    return 'Urinishlar chegarasiga yetdingiz. Keyinroq qayta urining.'
  const [row] = await sql`select owner,salt,verifier from smm_recovery where phone_key=${phoneKey}`
  const test = await derive(secret, phoneKey, pin, row?.salt || randomBytes(16).toString('hex'))
  if (!row || !timingSafeEqual(test, Buffer.from(row.verifier, 'hex')))
    return 'Telefon raqami yoki PIN mos kelmadi.'
  const jar = await cookies()
  const previous = jar.get(deviceCookie)?.value
  const token = randomBytes(32).toString('hex')
  await sql.begin(async (tx) => {
    if (previous) await tx`delete from smm_device where session_hash=${sessionHash(previous)}`
    await tx`delete from smm_device where expires_at<=now()`
    await tx`delete from smm_attempt where until_at<=now() or bucket in (${'short:' + phoneKey},${'day:' + phoneKey})`
    await tx`insert into smm_device(session_hash,owner,expires_at) values(${sessionHash(token)},${row.owner},now()+interval '365 days')`
  })
  jar.delete('smm-admin')
  jar.set(deviceCookie, token, {
    sameSite: 'lax',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 31536000,
  })
  return ''
}
export async function leaveDevice() {
  const jar = await cookies()
  const token = jar.get(deviceCookie)?.value
  if (token) await db()`delete from smm_device where session_hash=${sessionHash(token)}`
  jar.delete(deviceCookie)
  jar.delete('smm-admin')
}
