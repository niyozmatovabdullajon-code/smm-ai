'use client'

import { useState } from 'react'
import { Volume2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { VOICE_STYLES } from '@/lib/smm-data'
import { Waveform } from './waveform'

export function VoiceSelector({ value, onChange, sample }: { value: string; onChange: (id: string) => void; sample: string }) {
  const [speaking, setSpeaking] = useState<string | null>(null)

  const preview = (id: string) => {
    const style = VOICE_STYLES.find((v) => v.id === id)
    if (!style || typeof window === 'undefined' || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(sample || 'Assalomu alaykum, bu SMM AI diktor ovozi.')
    const voices = window.speechSynthesis.getVoices()
    utterance.voice = voices.find((v) => v.lang.startsWith('uz')) ?? voices.find((v) => v.lang.startsWith('tr')) ?? null
    utterance.rate = style.rate
    utterance.pitch = style.pitch
    utterance.onend = () => setSpeaking(null)
    utterance.onerror = () => setSpeaking(null)
    setSpeaking(id)
    window.speechSynthesis.speak(utterance)
  }

  return (
    <section aria-labelledby="ovoz" className="flex flex-col gap-3">
      <h3 id="ovoz" className="text-sm font-bold">
        Ovoz uslubini tanlang
      </h3>
      <div role="radiogroup" aria-labelledby="ovoz" className="grid grid-cols-2 gap-2">
        {VOICE_STYLES.map((style, index) => {
          const selected = value === style.id
          return (
            <div
              key={style.id}
              className={cn('flex flex-col gap-2 rounded-xl border-2 bg-card p-3 transition-colors', selected ? 'border-primary bg-accent' : 'border-border')}
            >
              <button type="button" role="radio" aria-checked={selected} onClick={() => onChange(style.id)} className="flex flex-col gap-1 text-left">
                <span className="text-sm font-bold leading-tight">{style.title}</span>
                <span className="text-xs leading-relaxed text-muted-foreground">{style.description}</span>
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => preview(style.id)}
                  aria-label={`${style.title} namunasini eshitish`}
                  className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground"
                >
                  <Volume2 className="size-3.5" />
                </button>
                <Waveform seed={index + 2} count={18} active={speaking === style.id} className="h-5" />
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
