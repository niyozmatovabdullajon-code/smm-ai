import { drawStamp, prepareStamp, type Stamp } from './montage'
import { defaultMark, type Brand } from './brand'
export type Slide = { title: string; body: string }
export const stampFor = (brand: Brand) => prepareStamp({ ...brand, mark: brand.mark || defaultMark })
export function frame(
  canvas: HTMLCanvasElement,
  slides: Slide[],
  elapsed: number,
  seconds: number,
  stamp?: Stamp,
) {
  const ctx = canvas.getContext('2d')!
  const page = Math.min(slides.length - 1, Math.floor(elapsed / seconds)),
    t = elapsed / seconds - page
  const slide = slides[page],
    accent = ['#80f5d8', '#ffc778', '#c0b1ff', '#ffb1d1'][page % 4]
  const gradient = ctx.createLinearGradient(0, 0, 720, 1280)
  gradient.addColorStop(0, '#101428')
  gradient.addColorStop(0.62, '#1e2048')
  gradient.addColorStop(1, '#101124')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 720, 1280)
  ctx.save()
  ctx.translate(610, 340 + 80 * t)
  ctx.rotate(t * 0.45)
  for (let i = 0; i < 12; i++) {
    ctx.strokeStyle = accent + '35'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.ellipse(0, 0, 132 + i * 13, 285, i * 0.13, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
  ctx.save()
  const ease = 1 - Math.pow(1 - Math.min(t * 6, 1), 3)
  ctx.globalAlpha = Math.min(ease, Math.max(0, (1 - t) * 12))
  ctx.translate(0, (1 - ease) * 44)
  ctx.fillStyle = accent
  ctx.font = 'bold 25px sans-serif'
  ctx.fillText('DARS    /    0' + (page + 1) + '   —   0' + slides.length, 58, 228)
  function block(text: string, y: number, height: number, size: number, bold: boolean) {
    let lines: string[] = []
    for (; size > 15; size--) {
      ctx.font = (bold ? '800 ' : '500 ') + size + 'px sans-serif'
      lines = ['']
      for (const word of text.trim().split(/\s+/)) {
        let i = lines.length - 1
        if (ctx.measureText(lines[i] + ' ' + word).width > 598 && lines[i]) {
          lines.push('')
          i++
        }
        if (lines[i]) lines[i] += ' '
        for (const char of word) {
          if (ctx.measureText(lines[i] + char).width > 600) {
            lines.push('')
            i++
          }
          lines[i] += char
        }
      }
      if (lines.length * size * 1.28 <= height) break
    }
    ctx.fillStyle = bold ? '#fff' : '#e4e7ff'
    ctx.textBaseline = 'top'
    lines.forEach((line, i) => ctx.fillText(line, 58, y + i * size * 1.28, 604))
  }
  block(slide.title, 290, 260, 68, true)
  block(slide.body, 740, 335, 43, false)
  ctx.restore()
  const width = 604 / slides.length
  slides.forEach((_, i) => {
    ctx.fillStyle = '#ffffff30'
    ctx.fillRect(58 + i * width, 1110, width - 9, 8)
    ctx.fillStyle = accent
    ctx.fillRect(58 + i * width, 1110, (width - 9) * (i < page ? 1 : i === page ? t : 0), 8)
  })
  drawStamp(ctx, stamp)
}
export async function recordLesson(
  canvas: HTMLCanvasElement,
  slides: Slide[],
  seconds: number,
  brand: Brand,
  music: File | undefined,
  progress: (v: number) => void,
  signal: AbortSignal,
) {
  const mimeType = [
    'video/mp4;codecs=avc1.42E01F,mp4a.40.2',
    'video/webm;codecs=vp8,opus',
    'video/webm',
    'video/mp4',
  ].find((m) => MediaRecorder.isTypeSupported(m))
  if (!mimeType) throw Error()
  const audio = new AudioContext()
  const stream = canvas.captureStream(30)
  let recorder: MediaRecorder | undefined
  try {
    await audio.resume()
    const stamp = await stampFor(brand)
    const dest = audio.createMediaStreamDestination()
    stream.addTrack(dest.stream.getAudioTracks()[0])
    const gain = audio.createGain()
    gain.connect(dest)
    const duration = seconds * slides.length
    const buffer = music ? await audio.decodeAudioData(await music.arrayBuffer()) : null
    const start = audio.currentTime
    gain.gain.value = buffer?.duration ? 0.28 : 0.16
    gain.gain.setValueAtTime(gain.gain.value, start + duration - 0.7)
    gain.gain.linearRampToValueAtTime(0, start + duration)
    if (buffer) {
      const track = audio.createBufferSource()
      track.buffer = buffer
      track.loop = true
      track.connect(gain)
      track.start()
    } else {
      for (let i = 0; i < duration * 2; i++) {
        const note = audio.createOscillator(),
          amp = audio.createGain(),
          at = start + i * 0.5
        note.frequency.value = [261.63, 329.63, 392, 493.88, 220, 329.63, 440, 392][i % 8]
        note.connect(amp)
        amp.connect(gain)
        amp.gain.setValueAtTime(0, at)
        amp.gain.linearRampToValueAtTime(0.55, at + 0.04)
        amp.gain.exponentialRampToValueAtTime(0.001, at + 1.35)
        note.start(at)
        note.stop(at + 1.36)
      }
    }
    const rec = (recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4500000 }))
    const pieces: Blob[] = []
    return await new Promise<Blob>((resolve, reject) => {
      let raf = 0
      const abort = () => {
        cancelAnimationFrame(raf)
        reject(Error())
      }
      signal.addEventListener('abort', abort, { once: true })
      rec.ondataavailable = (e) => {
        if (e.data.size) pieces.push(e.data)
      }
      rec.onerror = abort
      rec.onstop = () => {
        signal.removeEventListener('abort', abort)
        if (!pieces.length) reject(Error())
        else resolve(new Blob(pieces, { type: mimeType }))
      }
      if (signal.aborted) return abort()
      rec.start(500)
      function paint() {
        try {
          const t = audio.currentTime - start
          frame(canvas, slides, Math.min(t, duration), seconds, stamp)
          progress(Math.min(100, Math.floor((100 * t) / duration)))
          if (t >= duration) rec.stop()
          else raf = requestAnimationFrame(paint)
        } catch {
          abort()
        }
      }
      paint()
    })
  } finally {
    if (recorder?.state === 'recording') recorder.stop()
    stream.getTracks().forEach((track) => track.stop())
    await audio.close()
  }
}
