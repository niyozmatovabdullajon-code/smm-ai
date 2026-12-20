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
  'business',
  'business',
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
      "export * from './app/business-actions';export {runDispatch} from './lib/business';export * from './app/growth-actions';export {GET as cron} from './app/api/cron/telegram/route';export {seal} from './lib/telegram';export * from './app/cabinet-actions';export * from './app/seller-actions';export {POST as tg} from './app/api/telegram/webhook/route';export {POST as ig} from './app/api/instagram/webhook/route';export {defaults} from './lib/seller';export {db} from './lib/database'",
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
        b.onLoad({ filter: /database\.ts$/ }, ({ path }) => ({
          contents: fs.readFileSync(path, 'utf8').replace('max: 4,', 'max: 1,'),
          loader: 'ts',
        }))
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
  pauseCampaign,
  createCampaign,
  runDispatch,
  businessList,
  reviewVip,
  redeemBonus,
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
      facts: {
        product: 'Demo mahsulot',
        prices: 'Narx 23',
        faq: '',
        benefits: '',
        payment: 'Operatorga yozing',
      },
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
  console.log(
    'PASS PDF request, 30 quizzes, pause/resume, wallet, snapshots, timed ad and CRM owner notification',
  )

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
    if (url === process.env.TG_STATS_URL)
      return Response.json([{ id: job, views: 350, forwards: 12, joined: 4 }])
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
  const calls = []
  let joined = false
  const previous = global.fetch
  global.fetch = async (url, init) => {
    const method = url.split('/').pop(),
      body = init.body instanceof FormData ? init.body : JSON.parse(init.body)
    calls.push({ method, body })
    const result =
      method === 'getChat'
        ? { id: -100777, type: 'channel' }
        : method === 'getChatMember'
          ? body.user_id === 12345
            ? { status: 'administrator', can_invite_users: true, can_restrict_members: true }
            : { status: joined ? 'member' : 'left' }
          : method === 'createChatInviteLink'
            ? { invite_link: 'https://t.me/+demo' }
            : { message_id: calls.length + 500 }
    return Response.json({ ok: true, result })
  }
  const campaign = async (kind, fields) => {
    const form = new FormData()
    for (const [key, value] of Object.entries({ title: 'Test', kind, ...fields })) form.set(key, value)
    const result = await createCampaign(channel, form)
    assert.ok(result.link, result.error)
    return result.link.split('start=')[1]
  }
  const event = async (id, text, extra = {}) => {
    const message = {
      chat: { type: 'private', id },
      from: { id, is_bot: false },
      text,
      message_id: 22,
      ...extra,
    }
    const payload = text.startsWith('check:')
      ? { callback_query: { id: '1', from: message.from, message, data: text } }
      : { message }
    await tg(post(payload, { 'x-telegram-bot-api-secret-token': secret }))
  }
  const gift = await campaign('gift', { channels: '@demo', pdf: new File(['%PDF-1.4'], 'demo.pdf') })
  await pauseCampaign(channel, gift.slice(5), true)
  await event(401, '/start ' + gift)
  assert.match(calls.at(-1).body.text, /yopilgan/)
  await pauseCampaign(channel, gift.slice(5), false)
  await event(401, '/start ' + gift)
  assert.equal(calls.at(-1).body.reply_markup.inline_keyboard.at(-1)[0].callback_data, 'check:' + gift)
  joined = true
  await event(401, 'check:' + gift)
  assert.equal(calls.at(-1).method, 'sendDocument')
  joined = false
  await event(407, '/start ' + gift)
  joined = true
  const change = {
    chat_member: {
      chat: { id: -100777 },
      old_chat_member: { status: 'left' },
      new_chat_member: { status: 'member', user: { id: 407, is_bot: false } },
    },
  }
  await tg(post(change, { 'x-telegram-bot-api-secret-token': secret }))
  assert.equal(calls.at(-1).method, 'sendDocument')
  assert.equal(calls.at(-1).body.get('chat_id'), '407')
  const ref = await campaign('ref', { channels: '@demo', goal: 1, bonus: 2, link: 'https://example.org/pdf' })
  await event(401, '/start ' + ref)
  const invite = calls.at(-1).body.text.split('start=')[1]
  await event(401, '/start ' + invite)
  for (let i = 0; i < 2; i++) await event(402, '/start ' + invite)
  const [winner] =
    await dbSql`select points,coupon from smm_participant where person='401' and campaign=${ref.slice(4)}`
  assert.equal(winner.points, 1)
  assert.ok(winner.coupon)
  assert.equal(calls.filter((c) => c.body.text?.includes('yutdingiz')).length, 1)
  const oldJar = globalThis.jar
  globalThis.jar = new Map([['smm-owner', { value: 'a'.repeat(64) }]])
  await dbSql`update smm_wallet set balance=10 where owner=${owner}`
  assert.match(await redeemBonus(winner.coupon), /qo‘shildi/)
  assert.match(await redeemBonus(winner.coupon), /ishlatilgan/)
  globalThis.jar = oldJar
  assert.equal((await dbSql`select balance from smm_wallet where owner=${owner}`)[0].balance, 8)
  await event(408, '/start ' + ref)
  const personal = calls.at(-1).body.text.split('start=')[1]
  const binding = calls.at(-2).body.text.split('\n').at(-1)
  globalThis.jar = new Map([['smm-owner', { value: 'c'.repeat(64) }]])
  assert.match(await redeemBonus(binding), /ulandi/)
  globalThis.jar = oldJar
  await event(409, '/start ' + personal)
  assert.equal((await dbSql`select balance from smm_wallet where owner=${owner}`)[0].balance, 6)
  assert.equal((await dbSql`select redeemed from smm_participant where person='408'`)[0].redeemed, true)
  const web = await campaign('web', {
    link: 'https://example.org',
    pay: 'https://example.org/pay',
    offer: 'Taklif',
    start: '2035-10-20T20:00',
    end: '2035-10-20T21:00',
  })
  for (let i = 0; i < 2; i++) await event(403, '/start ' + web)
  const tasks = await dbSql`select id from smm_dispatch where person='403' order by due`
  assert.equal(tasks.length, 5)
  for (const t of tasks) {
    await dbSql`update smm_dispatch set due=now() where id=${t.id}`
    await runDispatch()
  }
  assert.equal(calls.at(-1).body.text, 'Taklif')
  await event(404, '/start ' + web)
  await event(404, '/stop_' + web.slice(4))
  assert.equal((await dbSql`select id from smm_dispatch where person='404' and not done`).length, 0)
  const vip = await campaign('vip', { chat: '-100777', days: 30, tariff: 'VIP 30' })
  joined = false
  await event(405, '/start ' + vip)
  await event(405, '', { reply_to_message: { message_id: calls.length + 500 }, photo: [{ file_id: 'demo' }] })
  const order = (await businessList(channel)).orders[0]
  assert.ok(order)
  assert.match(await reviewVip(channel, order.id, 'show'), /yuborildi/)
  assert.match(await reviewVip(channel, order.id, 'approve'), /saqlandi/)
  assert.match(await reviewVip(channel, order.id, 'approve'), /allaqachon/)
  assert.equal(calls.find((c) => c.method === 'createChatInviteLink').body.member_limit, 1)
  await dbSql`update smm_dispatch set due=now() where task='warn'`
  await runDispatch()
  assert.equal(calls.at(-1).body.reply_markup.inline_keyboard[0][0].text, 'Uzaytirish')
  await dbSql`update smm_vip_access set expires=now()-interval '1 second'`
  await dbSql`update smm_dispatch set due=now() where task='expire'`
  await runDispatch()
  assert.deepEqual(
    calls.slice(-2).map((c) => c.method),
    ['banChatMember', 'unbanChatMember'],
  )
  global.fetch = previous
  console.log(
    'PASS gift PDF, callback, referral, coupon, webinar chain, opt-out, VIP approval, warning and expiry',
  )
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
