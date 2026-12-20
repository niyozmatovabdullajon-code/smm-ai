// Mono PCM with a soft gate and bounded peak gain. Avoid amplifying silence.
export function voiceWav(samples: Float32Array, rate: number) {
  const buffer = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(buffer)
  const put = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i))
  }
  put(0, 'RIFF')
  view.setUint32(4, buffer.byteLength - 8, true)
  put(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  put(36, 'data')
  view.setUint32(40, samples.length * 2, true)
  let peak = 0
  for (const sample of samples) peak = Math.max(peak, Math.abs(sample))
  const gain = Math.min(8, 0.92 / Math.max(peak, 0.001))
  const release = Math.exp(-1 / (rate * 0.06))
  let envelope = 0
  for (let i = 0; i < samples.length; i++) {
    envelope = Math.max(Math.abs(samples[i]), envelope * release)
    const gate = Math.min(1, envelope / 0.012)
    view.setInt16(44 + 2 * i, Math.round(samples[i] * gain * gate * 32767), true)
  }
  return new Blob([buffer], { type: 'audio/wav' })
}

export async function cleanVoice(blob: Blob) {
  if (!blob.size || blob.size > 16 * 1024 * 1024) throw new RangeError('Audio 16 MB dan oshmasin.')
  const decoder = new OfflineAudioContext(1, 1, 16000)
  const audio = await decoder.decodeAudioData(await blob.arrayBuffer())
  if (audio.duration > 182) throw new RangeError('Audio 3 daqiqadan oshmasin.')
  // Bound the final request including overhead on serverless deployments.
  const rate = audio.duration <= 125 ? 16000 : 11025
  const ctx = new OfflineAudioContext(1, Math.ceil(audio.duration * rate), rate)
  const source = ctx.createBufferSource()
  source.buffer = audio
  const filter = ctx.createBiquadFilter()
  filter.type = 'highpass'
  filter.frequency.value = 85
  source.connect(filter).connect(ctx.destination)
  source.start()
  const rendered = await ctx.startRendering()
  return voiceWav(rendered.getChannelData(0), rate)
}
