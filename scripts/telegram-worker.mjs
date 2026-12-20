// Run as a separate long-lived process when the hosting platform has no minute cron.
import { setTimeout as delay } from 'node:timers/promises'

const url = new URL('/api/cron/telegram', process.env.SMM_ORIGIN)
if (!process.env.CRON_SECRET || (url.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(url.hostname))) {
  throw new Error('Set CRON_SECRET and a trusted HTTPS SMM_ORIGIN')
}
while (true) {
  try {
    const res = await fetch(url, {
      headers: { Authorization: 'Bearer ' + process.env.CRON_SECRET },
      signal: AbortSignal.timeout(55000),
      redirect: 'error',
    })
    if (!res.ok) console.error('Telegram worker HTTP', res.status)
    else console.info('Telegram confirmed', (await res.json()).confirmed)
  } catch {
    console.error('Telegram worker could not reach the application')
  }
  await delay(60000 - (Date.now() % 60000))
}
