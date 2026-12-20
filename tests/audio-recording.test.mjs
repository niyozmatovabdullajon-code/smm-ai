import assert from 'node:assert/strict'
import test from 'node:test'
import { startRecording } from '../lib/audio-recording.ts'

const flush = () => new Promise((resolve) => setImmediate(resolve))

function fixture(t, { delay, fail } = {}) {
  const events = []
  const tracks = [0, 1].map((id) => ({ stop: () => events.push('release' + id) }))
  const stream = { getTracks: () => tracks }
  const mock = (object, name, value) => {
    const original = Object.getOwnPropertyDescriptor(object, name)
    Object.defineProperty(object, name, { value, configurable: true })
    t.after(() => original ? Object.defineProperty(object, name, original) : delete object[name])
  }
  mock(navigator, 'mediaDevices', { getUserMedia: async () => {
    if (delay) await delay
    return stream
  } })
  mock(globalThis, 'MediaRecorder', class {
    state = 'inactive'
    mimeType = 'audio/webm'
    start() {
      if (fail) throw new Error('Unsupported')
      this.state = 'recording'
    }
    stop() {
      events.push('stop')
      this.state = 'inactive'
      queueMicrotask(() => {
        this.ondataavailable?.({ data: new Blob(['audio']) })
        this.onstop?.()
      })
    }
  })
  t.mock.timers.enable({ apis: ['setInterval', 'Date'] })
  const session = startRecording({
    onStart: () => events.push('start'),
    onTick: () => events.push('tick'),
    onAudio: (blob) => events.push(blob.size),
    onError: () => events.push('error'),
  })
  return { session, events }
}

test('leaving the editor stops the timer and all tracks, without transcribing', async (t) => {
  const { session, events } = fixture(t)
  await flush()
  t.mock.timers.tick(500)
  session.cancel()
  t.mock.timers.tick(5000)
  await flush()
  assert.deepEqual(events, ['start', 'tick', 'stop', 'release0', 'release1'])
})

test('permission granted after navigation immediately releases the microphone', async (t) => {
  const permission = Promise.withResolvers()
  const { session, events } = fixture(t, { delay: permission.promise })
  await flush()
  session.cancel()
  permission.resolve()
  await flush()
  assert.deepEqual(events, ['release0', 'release1'])
})

test('manual stop keeps the final audio chunk and clears the interval', async (t) => {
  const { session, events } = fixture(t)
  await flush()
  session.stop()
  t.mock.timers.tick(2000)
  await flush()
  assert.deepEqual(events, ['start', 'stop', 'release0', 'release1', 5])
})

test('failure while starting releases the microphone', async (t) => {
  const { events } = fixture(t, { fail: true })
  await flush()
  assert.deepEqual(events, ['release0', 'release1', 'error'])
})
