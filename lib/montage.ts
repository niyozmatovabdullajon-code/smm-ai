export type Cue = { start: number; end: number; text: string }
export type Clip = {
  id: string
  url: string
  name: string
  duration: number
  start: number
  end: number
  speed: number
  volume: number
  rotate: number
  brightness: number
  filter: string
  zoom: number
  cues: Cue[]
}
export type Project = {
  clips: Clip[]
  music: string
  mix: number
  offset: number
  fit: boolean
  title: string
  color: string
}
export const lengthOf = (c: Clip) => (c.end - c.start) / c.speed
export const duration = (clips: Clip[]) => clips.reduce((n, c) => n + lengthOf(c), 0)
export function position(clips: Clip[], t: number) {
  let at = 0
  for (const c of clips) {
    if (t < at + lengthOf(c) || c === clips.at(-1))
      return { c, at, source: Math.min(c.end, c.start + Math.max(0, t - at) * c.speed) }
    at += lengthOf(c)
  }
  throw Error('Video qo‘shing')
}
export function subtitles(clips: Clip[]) {
  let at = 0,
    i = 0
  const stamp = (s: number) => new Date(Math.round(s * 1000)).toISOString().slice(11, 23).replace('.', ',')
  return clips
    .flatMap((c) => {
      const lines = c.cues
        .filter((q) => q.text.trim() && q.end > c.start && q.start < c.end && q.end > q.start)
        .sort((a, b) => a.start - b.start)
        .map((q) =>
          [
            ++i,
            stamp(at + (Math.max(q.start, c.start) - c.start) / c.speed) +
              ' --> ' +
              stamp(at + (Math.min(q.end, c.end) - c.start) / c.speed),
            q.text,
            '',
          ].join('\n'),
        )
      at += lengthOf(c)
      return lines
    })
    .join('\n')
}
function ready(el: HTMLMediaElement, event: string, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const clean = () => {
      clearTimeout(timer)
      el.removeEventListener(event, done)
      el.removeEventListener('error', fail)
      signal?.removeEventListener('abort', fail)
    }
    const done = () => {
        clean()
        resolve()
      },
      fail = () => {
        clean()
        reject(Error('Media ochilmadi. Boshqa formatni sinang.'))
      }
    const timer = setTimeout(fail, 12000)
    el.addEventListener(event, done)
    el.addEventListener('error', fail)
    signal?.addEventListener('abort', fail)
    if (signal?.aborted) fail()
  })
}
async function seek(el: HTMLMediaElement, t: number, signal?: AbortSignal) {
  if (Math.abs(el.currentTime - t) < 0.001 && !el.seeking) return
  const wait = ready(el, 'seeked', signal)
  el.currentTime = t
  await wait
}
export async function loadMedia(url: string, signal?: AbortSignal, audio = false) {
  const v = document.createElement('video')
  v.playsInline = true
  v.preload = 'auto'
  const wait = ready(v, 'loadeddata', signal)
  v.src = url
  await wait
  if (v.duration === Infinity) {
    await seek(v, 1e8, signal)
    await seek(v, 0, signal)
  }
  if (!Number.isFinite(v.duration) || v.duration < 0.15 || (!audio && !v.videoWidth))
    throw Error('Media davomiyligi yoki formati mos emas')
  return v
}
function paint(canvas: HTMLCanvasElement, v: HTMLVideoElement, c: Clip, p: Project, stamp?: Stamp) {
  const ctx = canvas.getContext('2d')!,
    w = canvas.width,
    h = canvas.height
  ctx.fillStyle = '#10121c'
  ctx.fillRect(0, 0, w, h)
  ctx.save()
  ctx.translate(w / 2, h / 2)
  ctx.rotate((c.rotate * Math.PI) / 180)
  const side = c.rotate % 180 !== 0
  const scale =
    (p.fit ? Math.min : Math.max)((side ? h : w) / v.videoWidth, (side ? w : h) / v.videoHeight) * c.zoom
  ctx.filter = 'brightness(' + c.brightness + '%) ' + c.filter
  ctx.drawImage(
    v,
    (-v.videoWidth * scale) / 2,
    (-v.videoHeight * scale) / 2,
    v.videoWidth * scale,
    v.videoHeight * scale,
  )
  ctx.restore()
  const size = Math.min(w, h) * 0.054
  ctx.font = 'bold ' + size + 'px sans-serif'
  ctx.textAlign = 'center'
  function label(str: string, y: number, color: string) {
    if (!str) return
    const width = Math.min(w * 0.9, ctx.measureText(str).width + size)
    ctx.fillStyle = '#000b'
    ctx.fillRect((w - width) / 2, y - size, width, size * 1.4)
    ctx.fillStyle = color
    ctx.fillText(str, w / 2, y, w * 0.86)
  }
  label(p.title, h * 0.14, 'white')
  const lines: string[] = []
  for (const word of c.cues
    .filter((q) => v.currentTime >= q.start && v.currentTime < q.end)
    .map((q) => q.text)
    .join(' ')
    .split(/\s+/)) {
    if (!word) continue
    const line = lines.at(-1)
    if (line && ctx.measureText(line + ' ' + word).width < w * 0.84) lines[lines.length - 1] += ' ' + word
    else lines.push(word)
  }
  lines.forEach((line, i) => label(line, h * 0.86 - (lines.length - 1 - i) * size * 1.45, p.color))
  drawStamp(ctx, stamp)
}
export async function still(
  canvas: HTMLCanvasElement,
  p: Project,
  time: number,
  signal: AbortSignal,
  brand: VideoBrand,
) {
  const stamp = await prepareStamp(brand)
  const { c, source } = position(p.clips, time)
  const v = await loadMedia(c.url, signal)
  await seek(v, Math.min(c.duration - 0.001, source), signal)
  if (!signal.aborted) paint(canvas, v, c, p, stamp)
}
export async function render(
  canvas: HTMLCanvasElement,
  p: Project,
  time: number,
  mode: 'play' | 'export' | 'audio',
  signal: AbortSignal,
  tick: (n: number) => void,
  brand: VideoBrand,
) {
  const context = new AudioContext()
  const recording = mode !== 'play',
    audio = mode === 'audio'
  const dest = context.createMediaStreamDestination()
  const output = recording ? dest : context.destination
  const media: HTMLMediaElement[] = []
  function connect(v: HTMLMediaElement, volume: number) {
    media.push(v)
    const gain = context.createGain()
    gain.gain.value = volume
    context.createMediaElementSource(v).connect(gain).connect(output)
  }
  const chunks: Blob[] = []
  let rec: MediaRecorder | undefined, result: Promise<Blob> | undefined
  try {
    await context.resume()
    const stamp = audio ? undefined : await prepareStamp(brand)
    const music = p.music && !audio ? await loadMedia(p.music, signal, true) : null
    if (music) {
      connect(music, p.mix)
      music.loop = true
      await seek(music, (p.offset + time) % music.duration, signal)
    }
    let at = 0
    for (const c of p.clips) {
      const base = at
      at += lengthOf(c)
      if (at <= time) continue
      const v = await loadMedia(c.url, signal)
      connect(v, audio ? 1 : c.volume)
      v.playbackRate = audio ? 1 : c.speed
      await seek(v, c.start + Math.max(0, time - base) * c.speed, signal)
      if (signal.aborted) throw Error()
      if (!audio) paint(canvas, v, c, p, stamp)
      if (recording && !rec) {
        const mimeType = (
          audio
            ? ['audio/webm', 'audio/mp4']
            : ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm', 'video/mp4']
        ).find((t) => MediaRecorder.isTypeSupported(t))
        if (!mimeType) throw Error('Brauzerda eksport mavjud emas')
        if (!audio) dest.stream.addTrack(canvas.captureStream(30).getVideoTracks()[0])
        const recorder = (rec = new MediaRecorder(dest.stream, { mimeType, videoBitsPerSecond: 6000000 }))
        result = new Promise((resolve) => {
          recorder.ondataavailable = (e) => {
            if (e.data.size) chunks.push(e.data)
          }
          recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType.split(';')[0] }))
        })
        recorder.start(1000)
      } else if (rec?.state === 'paused') rec.resume()
      await Promise.all([v.play(), music?.play()])
      let last = -1,
        changed = performance.now()
      while (!v.ended && v.currentTime < c.end) {
        if (signal.aborted || document.hidden || performance.now() - changed > 10000 || rec?.state === 'inactive')
          throw Error('Montaj uzildi. Oynani ochiq saqlang.')
        if (last !== v.currentTime) {
          last = v.currentTime
          changed = performance.now()
        }
        if (!audio) paint(canvas, v, c, p, stamp)
        tick(base + (v.currentTime - c.start) / c.speed)
        await new Promise((resolve) => setTimeout(resolve, 16))
      }
      v.pause()
      music?.pause()
      if (v.error) throw Error('Klipni o‘qib bo‘lmadi')
      rec?.pause()
      v.removeAttribute('src')
      v.load()
    }
    if (rec && result) {
      rec.stop()
      const blob = await result
      if (!blob.size || signal.aborted) throw Error('Eksport tugamadi')
      return blob
    }
  } finally {
    if (rec && rec.state !== 'inactive') rec.stop()
    media.forEach((m) => {
      m.pause()
      m.removeAttribute('src')
      m.load()
    })
    dest.stream.getTracks().forEach((t) => t.stop())
    void context.close()
  }
}

// Prepare once per playback. Both the profile preview and every exported frame use this renderer.
type VideoBrand = import('./brand').Brand
export type Stamp = { mark: NonNullable<VideoBrand['mark']>; name: string; image?: HTMLImageElement }
export async function prepareStamp(brand: VideoBrand): Promise<Stamp | undefined> {
  const mark = brand.mark
  if (!mark || !mark.opacity) return
  const name = mark.text ? brand.name.trim() : ''
  if (mark.logo && brand.logoUrl) {
    const image = new Image()
    image.src = brand.logoUrl
    await image.decode()
    return { image, name, mark }
  }
  if (name) return { name, mark }
}
export function stampOrigin(w: number, h: number, width: number, height: number, index: number) {
  const edge = Math.min(w, h) * 0.04
  return {
    x: edge + ((index % 3) / 2) * (w - 2 * edge - width),
    y: edge + (Math.floor(index / 3) / 2) * (h - 2 * edge - height),
  }
}
export function drawStamp(ctx: CanvasRenderingContext2D, stamp?: Stamp) {
  if (!stamp) return
  const { mark, image, name } = stamp
  const { width: w, height: h } = ctx.canvas
  const unit = Math.min(w, h) * { small: 0.065, medium: 0.095, large: 0.14 }[mark.size]
  ctx.save()
  ctx.globalAlpha = mark.opacity / 100
  ctx.font = 'bold ' + unit * 0.49 + 'px sans-serif'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  const iw = image ? unit * Math.min(2.2, image.naturalWidth / image.naturalHeight) : 0
  const ih = image ? (iw * image.naturalHeight) / image.naturalWidth : 0
  const textWidth = name ? Math.min(ctx.measureText(name).width, w * 0.8 - iw - unit * 0.5) : 0
  const gap = image && name ? unit * 0.22 : 0
  const pad = name ? unit * 0.21 : 0
  const width = iw + gap + textWidth + pad * 2,
    height = Math.max(ih, name ? unit * 0.68 : 0) + pad * 2
  const { x, y } = stampOrigin(w, h, width, height, mark.position)
  if (name) {
    ctx.fillStyle = 'rgba(9,12,29,0.78)'
    ctx.beginPath()
    ctx.roundRect(x, y, width, height, unit * 0.3)
    ctx.fill()
    ctx.fillStyle = 'white'
    ctx.fillText(name, x + pad + iw + gap, y + height / 2, textWidth)
  }
  if (image) ctx.drawImage(image, x + pad, y + (height - ih) / 2, iw, ih)
  ctx.restore()
}
