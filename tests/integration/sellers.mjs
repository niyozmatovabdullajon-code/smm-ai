import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import { build } from 'esbuild'
import fs from 'node:fs'
import { createHash, createHmac } from 'node:crypto'
import assert from 'node:assert/strict'
const db = await PGlite.create()
for (const file of [
  'telegram',
  'studio',
  'sellers',
  'sellers',
  'cabinet',
  'cabinet',
  'telegram-growth',
  'telegram-growth',
])
  await db.exec(fs.readFileSync('db/' + file + '.sql', 'utf8'))
const server = new PGLiteSocketServer({ db, port: 55436, host: '127.0.0.1', maxConnections: 6 })
await server.start()
const user = 'f'.repeat(64),
  owner = createHash('sha256').update(user).digest('hex')
Object.assign(process.env, {
  RECOVERY_SECRET: 'test-only-'.repeat(4),
  APP_URL: 'https://example.org',
  BOT_ENCRYPTION_KEY: Buffer.alloc(32, 5).toString('base64'),
  DATABASE_URL: 'postgres://postgres:postgres@127.0.0.1:55436/postgres',
  IG_APP_SECRET: 'example',
  IG_VERIFY_TOKEN: 'test',
  IG_GRAPH_VERSION: 'v22.0',
  IG_ACCOUNTS: JSON.stringify([{ id: '213', owner, brand: 0, token: 'demo' }]),
})
globalThis.queue = []
globalThis.jar = new Map([['smm-owner', { value: user }]])
await build({
  stdin: {
    contents:
      "export * from './app/growth-actions';export {GET as cron} from './app/api/cron/telegram/route';export {seal} from './lib/telegram';export * from './app/cabinet-actions';export * from './app/seller-actions';export {POST as tg} from './app/api/telegram/webhook/route';export {POST as ig} from './app/api/instagram/webhook/route';export {defaults} from './lib/seller';export {db} from './lib/database'",
    resolveDir: process.cwd(),
  },
  platform: 'node',
  bundle: true,
  format: 'cjs',
  outfile: new URL('./.seller-test.generated.cjs', import.meta.url).pathname,
  plugins: [
    {
      name: 'stub',
      setup(b) {
        b.onResolve({ filter: /^next\/(headers|server)$/ }, () => ({ path: 'next', namespace: 'mock' }))
        b.onLoad({ filter: /.*/, namespace: 'mock' }, () => ({
          contents:
            'export const cookies=async()=>({get:k=>jar.get(k),set:(k,v)=>jar.set(k,{value:v}),delete:k=>jar.delete(k),has:k=>jar.has(k)});export const after=f=>globalThis.queue.push(f)',
        }))
      },
    },
  ],
})
const {
  growthAction,
  growthStatus,
  alertLink,
  generateGrowth,
  cron,
  seal,
  accountAction,
  cabinet,
  saveBrand,
  leaveDevice,
  configureSeller,
  sellerStatus,
  tg,
  ig,
  defaults,
  db: getDb,
} = (await import('./.seller-test.generated.cjs')).default
let secret
let sent = []
global.fetch = async (url, init) => {
  const body = JSON.parse(init.body)
  if (url.endsWith('getMe'))
    return Response.json({ ok: true, result: { id: 12345, is_bot: true, username: 'test' } })
  if (url.endsWith('getWebhookInfo')) return Response.json({ ok: true, result: { url: '' } })
  if (url.endsWith('setWebhook')) {
    secret = body.secret_token
    return Response.json({ ok: true, result: true })
  }
  sent.push(body)
  return url.endsWith('sendMessage')
    ? Response.json({ ok: true, result: { message_id: 5 } })
    : Response.json({ message_id: 'ok' })
}
try {
  const templates = { ...defaults, price: '25 000' }
  assert.equal(await configureSeller('telegram', 0, true, templates, '12345:' + 'x'.repeat(27), ''), '')
  const post = (data, headers) =>
    new Request('https://example.org', { method: 'POST', body: JSON.stringify(data), headers })
  const telegram = {
    update_id: 55,
    message: {
      from: { id: 222, is_bot: false, first_name: 'Demo' },
      chat: { id: 222, type: 'private' },
      text: 'Narxi qancha?',
    },
  }
  assert.equal((await tg(post(telegram, {}))).status, 403)
  for (let j = 0; j < 2; j++)
    assert.equal((await tg(post(telegram, { 'x-telegram-bot-api-secret-token': secret }))).status, 200)
  assert.equal(sent.length, 1)
  assert.equal(sent[0].text, '25 000')
  assert.equal((await sellerStatus('telegram', 0)).recent[0].state, 'sent')
  assert.equal((await sellerStatus('telegram', 1)).recent.length, 0)
  assert.equal(await configureSeller('instagram', 0, true, templates, '', ''), '')
  const insta = {
    object: 'instagram',
    entry: [
      {
        id: '213',
        messaging: [{ sender: { id: '8' }, message: { mid: 'a', text: 'narx' } }],
        changes: [{ field: 'comments', value: { id: '1', from: { id: '88' }, text: '+' } }],
      },
    ],
  }
  async function deliver() {
    const sig = createHmac('sha256', 'example').update(JSON.stringify(insta)).digest('hex')
    assert.equal((await ig(post(insta, { 'x-hub-signature-256': 'sha256=' + sig }))).status, 200)
    for (const f of queue.splice(0)) await f()
  }
  await deliver()
  await deliver()
  assert.equal(sent.length, 2)
  assert.equal(sent[1].message.text, '25 000')
  assert.equal(await configureSeller('instagram', 0, false, defaults, '', ''), '')
  insta.entry[0].messaging[0].message.mid = 'b'
  await deliver()
  assert.equal(sent.length, 2)
  const dbSql = getDb()
  const channel = crypto.randomUUID()
  const token = seal('12345:demo', [owner, 0, '-100777'].join(':'))
  await dbSql`insert into smm_channel(id,owner,brand,chat,title,secret,seller) values(${channel},${owner},0,'-100777','Demo',${token},false)`
  await dbSql`update smm_wallet set balance=50 where owner=${owner}`
  process.env.CRON_SECRET = 'only-for-local-tests'
  process.env.GEMINI_API_KEY = 'local'
  const quiz = { text: 'Savol?', options: ['1', '2', '3', '4'], correct: 1, explanation: 'Izoh' }
  const items = Array.from({ length: 30 }, (_, i) => ({ ...quiz, text: 'Savol ' + i }))
  const record = global.fetch
  let polls = 0
  global.fetch = async (url, init) => {
    if (url.endsWith('/sendPoll')) return Response.json({ ok: true, result: { message_id: 100 + ++polls } })
    if (url.endsWith('/getChatMemberCount')) return Response.json({ ok: true, result: 125 })
    if (url.includes(':generateContent')) {
      const part = JSON.parse(init.body).contents[0].parts
      assert.equal(part[1].inlineData.mimeType, 'application/pdf')
      return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ items }) }] } }] })
    }
    return record(url, init)
  }
  const form = new FormData()
  form.set('task', 'quiz')
  form.set('pdf', new File(['%PDF-1.4 mock'], 'quiz.pdf', { type: 'application/pdf' }))
  assert.deepEqual((await generateGrowth(channel, form)).items, items)
  const run = (cmd) => growthAction(channel, cmd)
  const request = crypto.randomUUID()
  assert.match(await run({ type: 'start', items, request, minutes: 3 }), /Navbat yaratildi/)
  const tick = () =>
    cron(new Request('https://example.org', { headers: { authorization: 'Bearer only-for-local-tests' } }))
  const advance = () =>
    dbSql`update smm_job set due=now()-interval '1 second' where series=${request} and state='queued'`
  await tick()
  assert.equal(polls, 1)
  await run({ type: 'pause', series: request })
  await advance()
  await tick()
  assert.equal(polls, 1)
  await run({ type: 'resume', series: request })
  for (let i = 1; i < 30; i++) {
    await advance()
    await tick()
  }
  const status = await growthStatus(channel)
  assert.equal(status.series.sent, 30)
  assert.ok(status.series.finished)
  assert.equal(status.audience[0].members, 125)
  assert.equal(polls, 30)
  const [w] = await dbSql`select balance,held from smm_wallet where owner=${owner}`
  assert.equal(w.balance, 19)
  assert.equal(w.held, 0)
  assert.match(
    await run({
      type: 'facts',
      facts: { product: 'Demo mahsulot', prices: 'Narx 23', faq: '', benefits: '', payment: 'Operatorga yozing' },
      ai: false,
      comments: true,
    }),
    /saqlandi/,
  )
  const job = crypto.randomUUID()
  const at = '2035-01-01T10:00'
  assert.match(
    await run({ type: 'post', request: job, post: 'Reklama', ad: true, category: 'Sotuv', at }),
    /rejalashtirildi/,
  )
  await dbSql`update smm_job set due=now() where id=${job}`
  await tick()
  assert.ok(sent.at(-1).reply_markup.inline_keyboard[0][0].url.endsWith('ad_' + job))
  const webhook = async (text, id = 222) => {
    telegram.update_id++
    telegram.message.text = text
    telegram.message.chat.id = telegram.message.from.id = id
    await tg(post(telegram, { 'x-telegram-bot-api-secret-token': secret }))
  }
  const link = await alertLink(channel)
  await webhook('/start ' + link.split('start=')[1], 444)
  await webhook('/start ad_' + job)
  assert.match(sent.at(-1).text, /Demo mahsulot/)
  await webhook('To‘lashga tayyorman')
  assert.equal(sent.at(-1).text, 'Operatorga yozing')
  const [lead] = (await growthStatus(channel)).leads
  assert.ok(lead.ready && lead.notified)
  console.log('PASS PDF request, 30 quizzes, pause/resume, wallet, snapshots, timed ad and CRM owner notification')

  const comment = {
    update_id: 995,
    message: {
      message_id: 71,
      text: 'Qancha?',
      chat: { type: 'supergroup', id: -200 },
      from: { id: 888, is_bot: false },
      reply_to_message: {
        is_automatic_forward: true,
        forward_origin: { type: 'channel', chat: { id: -100777 }, message_id: 5 },
      },
    },
  }
  const count = sent.length
  for (let j = 0; j < 2; j++) await tg(post(comment, { 'x-telegram-bot-api-secret-token': secret }))
  assert.equal(sent.length, count + 1)
  assert.equal(sent.at(-1).chat_id, -200)
  assert.match(sent.at(-1).text, /Start/)
  comment.update_id++
  comment.message.from.id = 222
  await tg(post(comment, { 'x-telegram-bot-api-secret-token': secret }))
  assert.equal(sent.at(-1).chat_id, '222')
  assert.match(sent.at(-1).text, /Demo mahsulot/)
  process.env.TG_STATS_URL = 'https://stats.example.org'
  process.env.TG_STATS_KEY = 'test'
  const prev = global.fetch
  global.fetch = async (url, init) => {
    if (url === process.env.TG_STATS_URL) return Response.json([{ id: job, views: 350, forwards: 12, joined: 4 }])
    if (url.includes(':generateContent'))
      return Response.json({
        candidates: [{ content: { parts: [{ text: JSON.stringify({ text: 'Sinov tavsiyasi' }) }] } }],
      })
    return prev(url, init)
  }
  await tick()
  const measured = (await growthStatus(channel)).stats.find((r) => r.id === job)
  assert.equal(measured.views, 350)
  assert.equal(measured.joined, 4)
  const analysis = new FormData()
  analysis.set('task', 'analysis')
  assert.equal((await generateGrowth(channel, analysis)).text, 'Sinov tavsiyasi')
  const series = crypto.randomUUID()
  await dbSql`update smm_wallet set balance=0 where owner=${owner}`
  await run({ type: 'start', items: [quiz], request: series, minutes: 30 })
  assert.equal((await growthStatus(channel)).series.state, 'empty')
  await dbSql`update smm_wallet set balance=1 where owner=${owner}`
  await run({ type: 'resume', series })
  await tick()
  assert.equal((await growthStatus(channel)).series.sent, 1)
  console.log('PASS consent-aware discussion, reach import, analysis and empty wallet recovery')
  const brand = {
    name: 'Demo',
    phone: '',
    audience: '',
    watermark: '@demo',
    priceList: '',
    mark: { size: 'medium', opacity: 75, position: 4, text: true, logo: false },
  }
  await saveBrand(0, brand)
  await saveBrand(1, { ...brand, name: 'Second' })
  const original = await cabinet()
  assert.equal(original.brands.length, 2)
  const phone = '+998 90 000 00 00'
  assert.equal(await accountAction('save', phone, '0421'), '')
  globalThis.jar = new Map([['smm-owner', { value: 'd'.repeat(64) }]])
  assert.equal((await cabinet()).brands.length, 0)
  assert.ok(await accountAction('save', phone, '0123'))
  assert.ok(await accountAction('restore', phone, '7550'))
  assert.equal((await cabinet()).restored, false)
  assert.equal(await accountAction('restore', '+998900000000', '0421'), '')
  const restored = await cabinet()
  assert.equal(restored.restored, true)
  assert.equal(restored.storageScope, original.storageScope)
  assert.deepEqual(restored.brands.find((b) => b.slot === 0).profile, brand)
  assert.equal(restored.brands.find((b) => b.slot === 1).profile.name, 'Second')
  await leaveDevice()
  assert.equal((await cabinet()).brands.length, 0)
  console.log('PASS account, independent sessions and brand recovery')
  console.log('PASS telegram + direct, duplicate, public comment, disabled, isolation')
} finally {
  await getDb().end({ timeout: 1 })
  await server.stop()
  await db.close()
  fs.rmSync(new URL('./.seller-test.generated.cjs', import.meta.url), { force: true })
}
