import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { duration, position, subtitles } from '../lib/montage.ts'
import { validSignature, events } from '../lib/instagram.ts'
const clips = [
  { start: 1, end: 5, speed: 2, cues: [{ start: 0, end: 2, text: 'Birinchi' }] },
  { start: 0, end: 4, speed: 1, cues: [{ start: 1, end: 5, text: 'Oxiri' }] },
]
test('cut, playback speed and exact clip boundaries use one timeline', () => {
  assert.equal(duration(clips), 6)
  assert.equal(position(clips, 1).source, 3)
  assert.equal(position(clips, 2).c, clips[1])
  assert.equal(position(clips, 6).source, 4)
  assert.match(subtitles(clips), /00:00:00,000 --> 00:00:00,500/)
  assert.match(subtitles(clips), /00:00:03,000 --> 00:00:06,000/)
})
test('webhook requires original signed bytes', () => {
  const data = Buffer.from('hello')
  const signature = 'sha256=' + createHmac('sha256', 'example').update(data).digest('hex')
  assert.ok(validSignature(data, signature, 'example'))
  assert.equal(validSignature(Buffer.from('other'), signature, 'example'), false)
  assert.equal(validSignature(data, '', ''), false)
})
test('only own account, ignore echoes and own comments', () => {
  const dm = { sender: { id: '9' }, message: { mid: 'm1', text: 'Kurs qancha?' } }
  const comment = {
    field: 'comments',
    value: { id: '5', from: { id: '3', username: 'user' }, media: { media_product_type: 'REELS' }, text: '+' },
  }
  const payload = {
    object: 'instagram',
    entry: [
      {
        id: '7',
        messaging: [dm, { ...dm, message: { ...dm.message, is_echo: true } }],
        changes: [comment, { ...comment, value: { ...comment.value, from: { id: '7' } } }],
      },
    ],
  }
  assert.equal(events(payload, ['6']).length, 0)
  assert.deepEqual(
    events(payload, ['7']).map((r) => [r.source, r.keyword]),
    [
      ['Reels', '+'],
      ['Direct', 'kurs'],
    ],
  )
})
