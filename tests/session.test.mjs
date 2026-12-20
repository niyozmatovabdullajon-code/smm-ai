import assert from 'node:assert/strict'
import test from 'node:test'
import { createAiRunner } from '../lib/limited-ai.ts'
import { editDraft, emptyDraft } from '../lib/post-drafts.ts'
import { statusLabel } from '../lib/service-status.ts'

test('Telegram readiness follows the selected workspace', () => {
  assert.equal(statusLabel('ovoz'), 'Tayyor')
  assert.equal(statusLabel('tg', true), 'Tayyor')
  assert.equal(statusLabel('video'), 'Tayyor')
  assert.equal(statusLabel('export'), 'Tayyor')
  for (const service of ['tg', 'insta', 'payment', 'referral']) {
    assert.equal(statusLabel(service), 'Ulanmagan')
  }
})

test('drafts keep all three edited formats, tab, voice and transcript by ID', () => {
  const content = {
    telegram: 'TG matni',
    reels: { hook: 'Kirish', caption: 'Reels matni', hashtags: ['#test'] },
    sales: 'Sotuv matni',
  }
  let drafts = editDraft([], 'first', { voice: 'diktor', transcript: 'Asl nusxa' })
  drafts = editDraft(drafts, 'first', { content, tab: 'sales' })
  drafts = editDraft(drafts, 'second', { transcript: 'Boshqa loyiha' })
  drafts = editDraft(drafts, 'first', ({ transcript }) => ({ transcript: transcript + '!' }))
  assert.deepEqual(drafts, [
    { id: 'first', voice: 'diktor', transcript: 'Asl nusxa!', content, tab: 'sales' },
    { ...emptyDraft('second'), transcript: 'Boshqa loyiha' },
  ])
})

function fixture() {
  const events = []
  const run = createAiRunner({
    setPending: (task) => events.push(task),
    charge: () => events.push('charge'),
    notify: () => events.push('notice'),
  })
  return { events, run, apply: (value) => events.push(value) }
}

for (const task of ['post', 'trend', 'quiz']) {
  test(task + ' costs one limit only after success, including after a rejected request', async () => {
    const { events, run, apply } = fixture()
    await run(1, task, async () => ({ ok: false, error: 'Failed' }), apply)
    await run(1, task, async () => { throw new Error('Disconnected') }, apply)
    await run(1, task, async () => ({ ok: true, data: 'result' }), apply)
    assert.deepEqual(events, [task, 'notice', null, task, 'notice', null, task, 'result', 'charge', null])
  })
}

test('no duplicate requests while pending, and no work at zero balance', async () => {
  const { events, run, apply } = fixture()
  const response = Promise.withResolvers()
  let requests = 0
  const request = () => {
    requests++
    return response.promise
  }
  await run(0, 'post', request, apply)
  const first = run(1, 'post', request, apply)
  await run(1, 'post', request, apply)
  await run(1, 'quiz', request, apply)
  assert.equal(requests, 1)
  assert.deepEqual(events, ['notice', 'post'])
  response.resolve({ ok: true, data: 'result' })
  await first
  assert.deepEqual(events, ['notice', 'post', 'result', 'charge', null])
})

test('leaving a temporary panel discards a late response without charging', async () => {
  const { events, run, apply } = fixture()
  const controller = new AbortController()
  const pending = run(1, 'trend', async () => ({ ok: true, data: 'late' }), apply, controller.signal)
  controller.abort()
  await pending
  assert.deepEqual(events, ['trend', null])
})
