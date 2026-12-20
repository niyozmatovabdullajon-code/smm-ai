import { db } from './database'
import { publish, unseal, UserError } from './telegram'

// Commit the claim before contacting Telegram. Never retry an ambiguous network outcome.
export async function deliver(id: string) {
  const sql = db()
  const job = await sql.begin(async (tx) => {
    const [row] = await tx`select j.payload,c.owner,c.secret,c.chat,c.brand from smm_job j
      join smm_channel c on c.id=j.channel where j.id=${id} and j.state='queued'
      and j.due<=now() and (j.series is null or exists(select 1 from smm_series s where s.id=j.series and not s.paused and s.finished is null for update)) for update of j skip locked`
    if (!row) return
    const [held] =
      await tx`update smm_wallet set held=held+1 where owner=${row.owner} and balance>held returning owner`
    if (!held) {
      await tx`update smm_job set state='empty',payload=null where id=${id}`
      return
    }
    await tx`update smm_job set state='sending',started=now() where id=${id}`
    return row
  })
  if (!job) return
  let message: number | null = null
  let state = 'unknown'
  try {
    const token = unseal(job.secret, [job.owner, job.brand, job.chat].join(':'))
    message = await publish(token, job.chat, job.payload)
    state = 'sent'
  } catch (error) {
    if (error instanceof UserError) state = 'failed'
  }
  await finish(id, job.owner, state, message)
  return message
}

export async function finish(id: string, owner: string, state: string, message: number | null) {
  await db().begin(async (tx) => {
    const [done] = await tx`update smm_job set state=${state},message_id=${message},payload=null
      where id=${id} and state='sending' returning id`
    if (done) await tx`update smm_wallet set held=held-1,balance=balance-${message ? 1 : 0} where owner=${owner}`
  })
}
