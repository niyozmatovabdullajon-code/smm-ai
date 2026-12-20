import { test } from 'node:test'
import assert from 'node:assert/strict'
import { changeTone, shorten, cyrillic } from '../lib/quick-edit.ts'

test('Uzbek letters, casing and links', () => {
  assert.equal(cyrillic("O‘zbekiston, G'isht, choy, yo‘l, yangi, e’lon!"), 'Ўзбекистон, Ғишт, чой, йўл, янги, эълон!')
  assert.equal(cyrillic('Salom @test #smm https://test.uz'), 'Салом @test #smm https://test.uz')
})
test('shorten respects complete sentences and keeps short inputs', () => {
  assert.equal(shorten('Birinchi gap.\nIkkinchi gap!'), 'Birinchi gap.')
  assert.equal(shorten('Salom!'), 'Salom!')
})
test('tone switches between conversational and formal', () => {
  assert.equal(changeTone('Salom! Bugun bizga yozing!'), 'Assalomu alaykum. Bugun biz bilan bog‘laning.')
  assert.equal(changeTone('Bugun biz bilan bog‘laning.'), 'Salom! Bugun bizga yozing!')
})
