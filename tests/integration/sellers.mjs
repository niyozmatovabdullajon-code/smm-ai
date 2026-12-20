import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import { build } from 'esbuild'
import fs from 'node:fs'
import { createHash, createHmac } from 'node:crypto'
import assert from 'node:assert/strict'
const db = await PGlite.create()
for (const file of ['telegram', 'studio', 'sellers', 'sellers'])
  await db.exec(fs.readFileSync('db/' + file + '.sql', 'utf8'))
const server = new PGLiteSocketServer({ db, port: 55436, host: '127.0.0.1', maxConnections: 6 })
await server.start()
const user = 'f'.repeat(64),
  owner = createHash('sha256').update(user).digest('hex')
Object.assign(process.env, {
  APP_URL: 'https://example.org',
  BOT_ENCRYPTION_KEY: Buffer.alloc(32, 5).toString('base64'),
  DATABASE_URL: 'postgres://postgres:postgres@127.0.0.1:55436/postgres',
  IG_APP_SECRET: 'example',
  IG_VERIFY_TOKEN: 'test',
  IG_GRAPH_VERSION: 'v22.0',
  IG_ACCOUNTS: JSON.stringify([{ id: '213', owner, brand: 0, token: 'demo' }]),
})
globalThis.queue = []
await build({
  stdin: {
    contents:
      "export * from './app/seller-actions';export {POST as tg} from './app/api/telegram/webhook/route';export {POST as ig} from './app/api/instagram/webhook/route';export {defaults} from './lib/seller';export {db} from './lib/database'",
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
            "export const cookies=async()=>({get:()=>({value:'" +
            user +
            "'})});export const after=f=>globalThis.queue.push(f)",
        }))
      },
    },
  ],
})
const {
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
  console.log('PASS telegram + direct, duplicate, public comment, disabled, isolation')
} finally {
  await getDb().end({ timeout: 1 })
  await server.stop()
  await db.close()
  fs.rmSync(new URL('./.seller-test.generated.cjs', import.meta.url), { force: true })
}
