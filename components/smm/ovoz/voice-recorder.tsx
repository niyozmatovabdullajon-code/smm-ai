'use client'

import { useEffect, useRef, useState } from 'react'
import { Loader2, Mic, Square, Upload } from 'lucide-react'
import { cleanVoice } from '@/lib/voice-clean'
import { startRecording } from '@/lib/audio-recording'
import { cn } from '@/lib/utils'
import { transcribeAudio } from '@/app/ai-actions'
import { Waveform } from '../studio/waveform'

const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export function VoiceRecorder({ onTranscript, onError }: { onTranscript: (text: string) => void; onError: (message: string) => void }) {
  const [phase, setPhase] = useState<'idle' | 'starting' | 'recording' | 'transcribing'>('idle')
  const [seconds, setSeconds] = useState(0)
  const recordingRef = useRef<ReturnType<typeof startRecording> | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const mounted = useRef(false)

  useEffect(() => {
    mounted.current = true
    const cancelRecording = () => {
      recordingRef.current?.cancel()
      recordingRef.current = null
    }
    const onPageHide = () => {
      cancelRecording()
      setPhase('idle')
    }
    window.addEventListener('pagehide', onPageHide)
    return () => {
      mounted.current = false
      window.removeEventListener('pagehide', onPageHide)
      cancelRecording()
    }
  }, [])

  const send = async (blob: Blob) => {
    setPhase('transcribing')
    try {
      const form = new FormData()
      const clean = await cleanVoice(blob)
      if (!mounted.current) return
      form.append('audio', clean, 'ovoz.wav')
      const result = await transcribeAudio(form)
      if (!mounted.current) return
      if (result.ok) onTranscript(result.data)
      else onError(result.error)
    } catch (error) {
      if (mounted.current) onError(error instanceof RangeError ? error.message : 'Audio matnga o‘girilmadi. Qayta urinib ko‘ring.')
    } finally {
      if (mounted.current) setPhase('idle')
    }
  }

  const start = () => {
    if (recordingRef.current) return
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      return onError('Brauzeringiz ovoz yozishni qo‘llamaydi. Audio fayl yuklang.')
    }
    setPhase('starting')
    recordingRef.current = startRecording({
      onStart: () => {
        setSeconds(0)
        setPhase('recording')
      },
      onTick: setSeconds,
      onAudio: (blob) => {
        recordingRef.current = null
        void send(blob)
      },
      onError: (message) => {
        recordingRef.current = null
        setPhase('idle')
        onError(message)
      },
    })
  }

  const recording = phase === 'recording'
  const busy = phase === 'starting' || phase === 'transcribing'

  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border bg-card px-4 py-6">
      <div className="relative flex size-32 items-center justify-center">
        {recording && <span className="absolute inset-0 animate-ping rounded-full bg-cta/30" aria-hidden />}
        <span className={cn('absolute inset-2 rounded-full transition-colors', recording ? 'bg-cta/20' : 'bg-primary/10')} aria-hidden />
        <button
          type="button"
          onClick={recording ? () => recordingRef.current?.stop() : start}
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
        <span className="font-mono text-sm font-semibold">{recording ? formatTime(seconds) : phase === 'starting' ? 'Mikrofon kutilmoqda…' : busy ? 'AI matnga o‘girmoqda…' : 'Bosing va gapiring'}</span>
        <span className="text-xs text-muted-foreground">3 daqiqa · 16 MB · shovqinni kamaytirish</span>
      </div>

      {recording && <Waveform seed={5} count={32} active className="h-8 w-full max-w-xs" />}

      <input
        ref={fileRef}
        type="file"
        accept="audio/*"
        disabled={busy || recording}
        className="sr-only"
        aria-label="Audio fayl yuklash"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) send(file)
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
