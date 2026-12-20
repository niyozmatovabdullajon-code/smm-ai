import test from 'node:test'
import assert from 'node:assert/strict'
import { publish, quizParts } from '../lib/telegram.ts'
import { ranking, readyToPay, batchSchema } from '../lib/growth.ts'

const q = {
  kind: 'batch',
  number: 3,
  text: 'A'.repeat(300),
  options: ['bir', 'ikki', 'uch', 'to‘rt'],
  correct: 1,
  explanation: 'Izoh',
}
test('30 questions maximum, four options and zero-based answer', () => {
  assert.ok(batchSchema.safeParse(Array(30).fill(q)).success)
  for (const input of [Array(31).fill(q), [{ ...q, correct: 4 }], [{ ...q, options: ['one', 'two'] }], []])
    assert.ok(!batchSchema.safeParse(input).success)
})
test('long options and oversized question move to plain messages before quiz', async (t) => {
  assert.equal(quizParts(q).chunks.length, 0)
  assert.equal(quizParts({ ...q, text: q.text + '?' }).chunks.length, 1)
  const question = { ...q, text: '😀'.repeat(3000), options: ['1'.repeat(101), 'ikki', 'uch', 'to‘rt'] }
  const requests = []
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    requests.push({ method: url.split('/').pop(), ...JSON.parse(init.body) })
    return Response.json({ ok: true, result: { message_id: 14 } })
  })
  await publish('example', '-100', question)
  const poll = requests.pop()
  assert.ok(requests.every((r) => r.method === 'sendMessage' && r.text.length <= 4096))
  assert.ok(
    requests
      .map((x) => x.text)
      .join('')
      .startsWith(question.text + '\nA) '),
  )
  assert.equal(poll.method, 'sendPoll')
  assert.deepEqual(
    poll.options.map((o) => o.text),
    ['A', 'B', 'C', 'D'],
  )
  assert.deepEqual(poll.correct_option_ids, [1])
  assert.equal(poll.type, 'quiz')
  assert.equal(poll.explanation, 'Izoh')
})
test('missing measurements excluded, zero counted, Tashkent hour wraps midnight', () => {
  const r = { category: 'quiz', sent_at: '2030-03-20T19:15:00Z' }
  assert.deepEqual(
    ranking(
      [
        { ...r, views: null },
        { ...r, views: 0 },
        { ...r, views: 40 },
      ],
      'views',
    ),
    [{ label: 'quiz · 00:00', mean: 20, n: 2 }],
  )
  assert.ok(readyToPay('To‘lashga tayyorman'))
  assert.ok(!readyToPay('To‘lashga tayyor emasman'))
})
