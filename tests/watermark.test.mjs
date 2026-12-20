import test from 'node:test'
import assert from 'node:assert/strict'
import { stampOrigin, prepareStamp, drawStamp } from '../lib/montage.ts'
import { brandSchema } from '../lib/brand.ts'
const brand = {
  name: 'Studio',
  audience: '',
  watermark: '',
  phone: '',
  priceList: '',
  mark: { size: 'medium', opacity: 75, position: 4, text: true, logo: false },
}
test('nine anchors keep the mark inside landscape, vertical and square video', () => {
  for (const [w, h] of [
    [720, 1280],
    [1280, 720],
    [1080, 1080],
  ]) {
    const pts = Array.from({ length: 9 }, (_, i) => stampOrigin(w, h, 240, 72, i))
    assert.equal(new Set(pts.map((p) => JSON.stringify(p))).size, 9)
    assert.deepEqual(pts[4], { x: (w - 240) / 2, y: (h - 72) / 2 })
    for (const { x, y } of pts) assert.ok(x > 0 && y > 0 && x + 240 < w && y + 72 < h)
  }
})
test('no mark on unconfigured brands or at zero opacity', async () => {
  assert.equal(await prepareStamp({ ...brand, mark: undefined }), undefined)
  assert.equal(await prepareStamp({ ...brand, mark: { ...brand.mark, opacity: 0 } }), undefined)
  assert.equal(await prepareStamp({ ...brand, mark: { ...brand.mark, text: false } }), undefined)
})
test('draw uses both text and logo, opacity and the requested anchor', async () => {
  const stamp = await prepareStamp(brand)
  stamp.image = { naturalWidth: 96, naturalHeight: 96 }
  const calls = []
  const ctx = {
    canvas: { width: 720, height: 1280 },
    measureText: () => ({ width: 120 }),
    save() {},
    restore() {},
    beginPath() {},
    roundRect() {},
    fill() {},
    drawImage(img, x, y) {
      calls.push([x, y])
    },
    fillText(t) {
      calls.push(t)
    },
  }
  drawStamp(ctx, stamp)
  assert.equal(ctx.globalAlpha, 0.75)
  assert.equal(calls[0], 'Studio')
  assert.ok(calls[1][0] < 360 && calls[1][1] < 640)
})
test('brand preferences reject unsupported positions and external image references', () => {
  assert.ok(brandSchema.safeParse(brand).success)
  assert.equal(brandSchema.safeParse({ ...brand, mark: { ...brand.mark, position: 9 } }).success, false)
  assert.equal(brandSchema.safeParse({ ...brand, logoUrl: 'https://example.org/logo.png' }).success, false)
})
