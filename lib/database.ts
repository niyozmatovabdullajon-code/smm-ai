import postgres from 'postgres'
import { createHash, randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'

let client: ReturnType<typeof postgres> | undefined

export function db() {
  if (!process.env.DATABASE_URL) throw new Error('Missing DATABASE_URL')
  return (client ??= postgres(process.env.DATABASE_URL, {
    max: 4,
    prepare: false,
    idle_timeout: 15,
    connect_timeout: 6,
  }))
}

// No account system yet. Never accept the owner from a form.
export async function ownerId() {
  const jar = await cookies()
  let id = jar.get('smm-owner')?.value
  if (!id || !/^[a-f0-9]{64}$/.test(id)) {
    id = randomBytes(32).toString('hex')
    jar.set('smm-owner', id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 31536000,
    })
  }
  const owner = createHash('sha256').update(id).digest('hex')
  await db()`insert into smm_wallet(owner) values (${owner}) on conflict do nothing`
  return owner
}

export async function chargeAi() {
  if (!process.env.DATABASE_URL) return
  const owner = await ownerId()
  const [charged] =
    await db()`update smm_wallet set balance=balance-1 where owner=${owner} and balance>held returning balance`
  if (!charged) throw new Error('No balance')
}
