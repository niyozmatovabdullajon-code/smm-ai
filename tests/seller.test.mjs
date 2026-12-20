import { test } from 'node:test'
import assert from 'node:assert/strict'
import { answer, defaults, templates, telegramMessage } from '../lib/seller.ts'

test('seller test and automatic delivery share the same approved texts', () => {
  const texts = templates.parse({ ...defaults, price: '25 000 so‘m' })
  for (const [q, k] of [
    ['/start', 'greeting'],
    ['Salom! Narxi QANCHA?', 'price'],
    ['Манзил', 'address'],
    ['курс', 'course'],
    ['+', 'course'],
    ['Telefon raqam', 'contact'],
    ['?', 'other'],
  ]) {
    assert.equal(answer(q, texts), texts[k])
  }
  assert.throws(() => templates.parse({ ...defaults, price: ' ' }))
})
test('telegram accepts private text and ignores groups, bots and other updates', () => {
  const message = {
    from: { id: 17, is_bot: false, first_name: 'Demo' },
    chat: { id: 17, type: 'private' },
    text: ' /start ',
  }
  const parse = (patch) => telegramMessage({ update_id: 1, message: { ...message, ...patch } })
  assert.equal(parse({}).body, '/start')
  assert.equal(parse({}).event, '1')
  assert.equal(parse({ chat: { id: 17, type: 'group' } }), undefined)
  assert.equal(parse({ chat: { id: 18, type: 'private' } }), undefined)
  assert.equal(parse({ from: { ...message.from, is_bot: true } }), undefined)
  assert.equal(parse({ text: '' }), undefined)
  assert.equal(telegramMessage({ update_id: 2, channel_post: message }), undefined)
})
