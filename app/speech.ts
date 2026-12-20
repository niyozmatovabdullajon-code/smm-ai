'use server'

import { db, ownerId } from '@/lib/database'

export async function synthesize(text: string) {
  const region = process.env.AZURE_SPEECH_REGION
  const key = process.env.AZURE_SPEECH_KEY
  if (!key || !region || !/^[a-z0-9]+$/.test(region)) return null
  if (typeof text !== 'string' || !text.trim() || text.length > 4096) return null
  if (process.env.DATABASE_URL) {
    const owner = await ownerId()
    const [row] = await db()`update smm_wallet set last_voice=now() where owner=${owner}
      and (last_voice is null or last_voice<now()-interval '5 seconds') returning owner`
    if (!row) return null
  }
  const escaped = text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  const res = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: 'POST',
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(30000),
    headers: {
      'Ocp-Apim-Subscription-Key': key,
      'Content-Type': 'application/ssml+xml',
      'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
      'User-Agent': 'SMMchi',
    },
    body: `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="uz-UZ"><voice name="uz-UZ-MadinaNeural">${escaped}</voice></speak>`,
  })
  if (!res.ok || !res.headers.get('content-type')?.startsWith('audio/')) return null
  const bytes = await res.arrayBuffer()
  return bytes.byteLength ? bytes : null
}
