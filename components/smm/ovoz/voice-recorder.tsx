'use client'

import { useRef, useState, useTransition } from 'react'
import { Loader2, Mic, Square, Upload } from 'lucide-react'
import { cn } from '@/lib/utils'
import { transcribeAudio } from '@/app/ai-actions'
import { Waveform } from '../studio/waveform'

const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export function VoiceRecorder({ onTranscript, onError }: { onTranscript: (text: string) => void; onError: (message: string) => void }) {
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [transcribing, startTranscribe] = useTransition()
  const recorderRef = useRef<MediaRecorder | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const send = (blob: Blob, name: string) => {
    const form = new FormData()
    form.append('audio', new File([blob], name, { type: blob.type || 'audio/webm' }))
    startTranscribe(async () => {
      const result = await transcribeAudio(form)
      if (result.ok) onTranscript(result.data)
      else onError(result.error)
    })
  }

  const start = async () => {
    if (!navigator.mediaDevices?.getUserMedia) return onError('Brauzeringiz ovoz yozishni qo‘llamaydi. Audio fayl yuklang.')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      const chunks: Blob[] = []
      recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data)
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        send(new Blob(chunks, { type: recorder.mimeType }), 'ovoz.webm')
      }
      recorder.start()
      recorderRef.current = recorder
      setSeconds(0)
      setRecording(true)
      const startedAt = Date.now()
      timerRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startedAt) / 1000)
        setSeconds(elapsed)
        if (elapsed >= 180) stop()
      }, 500)
    } catch {
      onError('Mikrofonga ruxsat berilmadi.')
    }
  }

  const stop = () => {
    if (timerRef.current) clearInterval(timerRef.current)
    recorderRef.current?.state === 'recording' && recorderRef.current.stop()
    setRecording(false)
  }

  const busy = transcribing

  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border bg-card px-4 py-6">
      <div className="relative flex size-32 items-center justify-center">
        {recording && <span className="absolute inset-0 animate-ping rounded-full bg-cta/30" aria-hidden />}
        <span className={cn('absolute inset-2 rounded-full transition-colors', recording ? 'bg-cta/20' : 'bg-primary/10')} aria-hidden />
        <button
          type="button"
          onClick={recording ? stop : start}
          disabled={busy}
          aria-label={recording ? 'Yozishni to‘xtatish' : 'Ovoz yozishni boshlash'}
          className={cn(
            'relative flex size-24 items-center justify-center rounded-full shadow-lg transition-transform active:scale-95 disabled:opacity-60',
            recording ? 'bg-cta text-cta-foreground' : 'bg-primary text-primary-foreground',
          )}
        >
          {busy ? <Loader2 className="size-9 animate-spin" /> : recording ? <Square className="size-8 fill-current" /> : <Mic className="size-10" />}
        </button>
      </div>

      <div className="flex flex-col items-center gap-1" aria-live="polite">
        <span className="font-mono text-sm font-semibold">{recording ? formatTime(seconds) : busy ? 'AI matnga o‘girmoqda…' : 'Bosing va gapiring'}</span>
        <span className="text-xs text-muted-foreground">Maksimal 3 daqiqa · o‘zbek tilida</span>
      </div>

      {recording && <Waveform seed={5} count={32} active className="h-8 w-full max-w-xs" />}

      <input
        ref={fileRef}
        type="file"
        accept="audio/*"
        className="sr-only"
        aria-label="Audio fayl yuklash"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) send(file, file.name)
          e.target.value = ''
        }}
      />
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        disabled={busy || recording}
        className="flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold hover:bg-muted disabled:opacity-50"
      >
        <Upload className="size-4" aria-hidden />
        Audio fayl yuklash
      </button>
    </div>
  )
}
