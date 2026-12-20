import test from 'node:test'
import assert from 'node:assert/strict'
import { verifyChannel, publish, parsePost, scheduleTime, seal, unseal } from '../lib/telegram.ts'
import { voiceWav } from '../lib/voice-clean.ts'

test('Tashkent date does not depend on browser or host timezone', () => {
  assert.equal(scheduleTime('2030-03-20T00:15', 0).toISOString(), '2030-03-19T19:15:00.000Z')
  for (const date of ['2000-01-01T10:00', '2030-02-30T10:00', '2030-03-20T00:15Z']) {
    assert.throws(() => scheduleTime(date, Date.UTC(2026, 0, 1)))
  }
})

test('encrypted credentials cannot move between workspaces', (t) => {
  const previous = process.env.BOT_ENCRYPTION_KEY
  t.after(() => {
    if (previous === undefined) delete process.env.BOT_ENCRYPTION_KEY
    else process.env.BOT_ENCRYPTION_KEY = previous
  })
  process.env.BOT_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString('base64')
  const saved = seal('example', 'owner:0:channel')
  assert.equal(unseal(saved, 'owner:0:channel'), 'example')
  assert.throws(() => unseal(saved, 'owner:1:channel'))
})

test('getChat and getMe are not enough without posting rights', async (t) => {
  const results = [
    { id: 12, is_bot: true },
    { id: -10012, type: 'channel' },
    { status: 'administrator', can_post_messages: false },
  ]
  t.mock.method(globalThis, 'fetch', async () => Response.json({ ok: true, result: results.shift() }))
  await assert.rejects(verifyChannel('test', '@channel'))
  assert.equal(results.length, 0)
})

test('only a confirmed positive Telegram message ID counts', async (t) => {
  const results = [
    { ok: false },
    { ok: true, result: {} },
    { ok: true, result: { message_id: 0 } },
    { ok: true, result: { message_id: 23 } },
  ]
  t.mock.method(globalThis, 'fetch', async () => Response.json(results.shift()))
  const send = () => publish('test', '@channel', { kind: 'text', text: 'Post' })
  for (let i = 0; i < 3; i++) await assert.rejects(send)
  assert.equal(await send(), 23)
})

test('quiz indexes, regular poll and multipart photo', async (t) => {
  const requests = []
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    requests.push([url.split('/').at(-1), init.body])
    return Response.json({ ok: true, result: { message_id: 4 } })
  })
  const form = new FormData()
  form.set('kind', 'quiz')
  form.set('text', 'Savol?')
  form.append('option', 'Ha')
  form.append('option', 'Yo‘q')
  form.set('correct', '2')
  assert.throws(() => parsePost(form))
  form.set('correct', '1')
  await publish('test', '@channel', parsePost(form))
  form.set('kind', 'poll')
  await publish('test', '@channel', parsePost(form))
  await publish('test', '@channel', { kind: 'photo', image: 'YQ==', mime: 'image/png', text: 'Izoh' })
  assert.equal(requests[0][0], 'sendPoll')
  assert.deepEqual(JSON.parse(requests[0][1]).correct_option_ids, [1])
  assert.equal(JSON.parse(requests[1][1]).correct_option_ids, undefined)
  assert.equal(requests[2][0], 'sendPhoto')
  assert.equal(requests[2][1].get('photo').size, 1)
})

test('WAV header, soft gate and peak normalization', async () => {
  const blob = voiceWav(new Float32Array([0, 0.001, 0.5, -0.5]), 16000)
  const view = new DataView(await blob.arrayBuffer())
  assert.equal(view.getUint32(24, true), 16000)
  assert.equal(view.getUint32(40, true), 8)
  assert.ok(view.getInt16(46, true) < 10)
  assert.ok(view.getInt16(48, true) > 30000)
  assert.equal(view.getInt16(48, true), -view.getInt16(50, true))
})
