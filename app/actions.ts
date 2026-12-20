'use server'
import { createHash, timingSafeEqual, randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'
import { db, ownerId } from '@/lib/database'
import { PLANS } from '@/lib/smm-data'
import { z } from 'zod'

const digest = (s: string) => createHash('sha256').update(s).digest()
export async function verifyAdminPin(pin: string): Promise<{ ok: boolean; error?: string }> {
  const expected = process.env.ADMIN_PIN
  if (!expected || !/^\d{8,12}$/.test(expected))
    return { ok: false, error: 'Serverda 8–12 raqamli ADMIN_PIN sozlang.' }
  if (typeof pin !== 'string' || !/^\d{8,12}$/.test(pin)) return { ok: false, error: '8–12 raqam kiriting' }
  const sql = db()
  const [row] = await sql`insert into smm_admin_attempt(bucket,attempts) values('admin',1)
 on conflict(bucket) do update set
 attempts=case when smm_admin_attempt.started<now()-interval '10 minutes' then 1 else smm_admin_attempt.attempts+1 end,
 started=case when smm_admin_attempt.started<now()-interval '10 minutes' then now() else smm_admin_attempt.started end returning attempts`
  if (row.attempts > 8) return { ok: false, error: '10 daqiqadan so‘ng urinib ko‘ring' }
  if (!timingSafeEqual(digest(pin), digest(expected))) return { ok: false, error: 'PIN noto‘g‘ri' }
  const key = randomBytes(32).toString('hex')
  await sql`delete from smm_admin_attempt where bucket='admin'`
  await sql`delete from smm_admin_session where expires<=now()`
  await sql`insert into smm_admin_session values(${digest(key).toString('hex')},now()+interval '15 minutes')`
  ;(await cookies()).set('smm-admin', key, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 900,
    path: '/',
  })
  return { ok: true }
}
async function admin() {
  const key = (await cookies()).get('smm-admin')?.value
  if (!key) throw Error()
  const token = digest(key).toString('hex')
  const [row] = await db()`select token from smm_admin_session where token=${token} and expires>now()`
  if (!row) throw Error()
  return token
}
export async function logout() {
  const token = await admin()
  await db()`delete from smm_admin_session where token=${token}`
  ;(await cookies()).delete('smm-admin')
}
export async function submitProof(form: FormData) {
  const plan = PLANS.find((p) => p.id === form.get('plan') && p.price > 0)
  const file = form.get('proof')
  if (
    !process.env.PAYMENT_INSTRUCTIONS ||
    !plan ||
    !(file instanceof File) ||
    file.size > 1500000 ||
    file.size < 10
  )
    throw Error()
  const buffer = Buffer.from(await file.arrayBuffer())
  const mime =
    buffer.subarray(0, 8).toString('hex') === '89504e470d0a1a0a'
      ? 'image/png'
      : buffer.subarray(0, 3).toString('hex') === 'ffd8ff'
        ? 'image/jpeg'
        : null
  if (!mime) throw Error()
  const owner = await ownerId()
  const proof = 'data:' + mime + ';base64,' + buffer.toString('base64')
  await db()`insert into smm_receipt(owner,plan,amount,credits,proof) values(${owner},${plan.id},${plan.price},${plan.limit},${proof})`
}
type Receipt = { id: string; plan: string; state: string; amount: number; created: Date }
export async function myBilling() {
  const owner = await ownerId()
  const rows = await db()<
    Receipt[]
  >`select id,plan,state,amount,created from smm_receipt where owner=${owner} order by created desc limit 30`
  const [wallet] = await db()`select expires from smm_wallet where owner=${owner}`
  return {
    rows: [...rows],
    expires: wallet.expires as Date | null,
    instructions: process.env.PAYMENT_INSTRUCTIONS || '',
  }
}
export async function overview() {
  await admin()
  const requests = await db()<
    (Receipt & { owner: string })[]
  >`select id,plan,state,amount,created,owner from smm_receipt order by (state='pending') desc,created desc limit 100`
  const users = await db()<
    { owner: string; balance: number; plan: string }[]
  >`select owner,balance,case when expires>now() then plan else 'start' end plan from smm_wallet order by expires desc nulls last limit 100`
  return { requests: [...requests], users: [...users] }
}
export async function proofImage(id: string) {
  await admin()
  const [row] = await db()`select proof from smm_receipt where id=${z.uuid().parse(id)}`
  return row.proof as string | null
}
export async function manage(action: 'approved' | 'rejected' | 'plus' | 'minus' | 'clean', id: string) {
  await admin()
  const sql = db()
  if (action === 'clean') {
    await sql`update smm_receipt set proof=null where reviewed<now()-interval '7 days' and proof is not null`
    return
  }
  if (action === 'plus' || action === 'minus') {
    const delta = action === 'plus' ? 1 : -1
    const [changed] =
      await sql`update smm_wallet set balance=balance+${delta} where owner=${id} and balance+${delta}>=held returning balance`
    if (!changed) throw Error()
    return
  }
  z.enum(['approved', 'rejected']).parse(action)
  await sql.begin(async (tx) => {
    const [r] =
      await tx`update smm_receipt set state=${action},reviewed=now() where id=${z.uuid().parse(id)} and state='pending' returning *`
    if (!r) throw Error()
    if (action === 'approved')
      await tx`update smm_wallet set balance=balance+${r.credits},plan=${r.plan},expires=greatest(now(),expires)+interval '1 month' where owner=${r.owner}`
  })
}
