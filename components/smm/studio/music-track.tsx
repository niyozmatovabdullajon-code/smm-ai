'use client'

import { useRef, useState } from 'react'
import { Music, Pause, Play, Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { MUSIC_TRACKS } from '@/lib/smm-data'
import { Waveform } from './waveform'

const CHORDS: Record<string, number[]> = {
  tinch: [261.6, 329.6, 392],
  motiv: [293.7, 370, 440],
  trend: [220, 277.2, 329.6],
  korporativ: [246.9, 311.1, 370],
  milliy: [196, 233.1, 293.7],
}

export function MusicTrack({
  trackId,
  onTrackChange,
  volume,
  onVolumeChange,
  progress,
}: {
  trackId: string | null
  onTrackChange: (id: string | null) => void
  volume: number
  onVolumeChange: (v: number) => void
  progress: number
}) {
  const [query, setQuery] = useState('')
  const [previewing, setPreviewing] = useState<string | null>(null)
  const ctxRef = useRef<AudioContext | null>(null)
  const results = MUSIC_TRACKS.filter((t) => `${t.title} ${t.mood}`.toLowerCase().includes(query.toLowerCase()))

  const preview = (id: string) => {
    if (previewing === id) {
      ctxRef.current?.close()
      ctxRef.current = null
      setPreviewing(null)
      return
    }
    ctxRef.current?.close()
    const ctx = new AudioContext()
    ctxRef.current = ctx
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(Math.max(volume / 100, 0.01) * 0.3, ctx.currentTime + 0.2)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 2.4)
    gain.connect(ctx.destination)
    CHORDS[id].forEach((freq) => {
      const osc = ctx.createOscillator()
      osc.type = 'triangle'
      osc.frequency.value = freq
      osc.connect(gain)
      osc.start()
      osc.stop(ctx.currentTime + 2.5)
    })
    setPreviewing(id)
    setTimeout(() => setPreviewing((p) => (p === id ? null : p)), 2500)
  }

  return (
    <section aria-labelledby="musiqa" className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 id="musiqa" className="flex items-center gap-1.5 text-sm font-bold">
          <Music className="size-4 text-primary" aria-hidden />
          Fon musiqasi (Ovoz: {volume}%)
        </h3>
      </div>
      <label className="relative">
        <span className="sr-only">AI musiqa qidirish</span>
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="AI musiqa topish: Tinch, Motivatsion, Trend…"
          className="w-full rounded-xl border bg-card py-2 pl-9 pr-3 text-sm outline-none focus:border-primary"
        />
      </label>
      <ul className="flex flex-col gap-1.5">
        {results.map((track) => {
          const selected = trackId === track.id
          return (
            <li key={track.id} className={cn('flex items-center gap-2 rounded-xl border bg-card p-2', selected && 'border-primary bg-accent')}>
              <button
                type="button"
                onClick={() => preview(track.id)}
                aria-label={previewing === track.id ? 'To‘xtatish' : `${track.title} namunasini eshitish`}
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"
              >
                {previewing === track.id ? <Pause className="size-3.5" /> : <Play className="size-3.5 translate-x-px" />}
              </button>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-semibold">{track.title}</span>
                <span className="text-xs text-muted-foreground">
                  {track.mood} · {track.duration}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onTrackChange(selected ? null : track.id)}
                className={cn(
                  'shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold',
                  selected ? 'bg-primary text-primary-foreground' : 'border text-foreground',
                )}
              >
                {selected ? 'Tanlangan' : 'Tanlash'}
              </button>
            </li>
          )
        })}
        {results.length === 0 && <li className="text-center text-xs text-muted-foreground">Hech narsa topilmadi</li>}
      </ul>
      {trackId && (
        <div className="flex items-center gap-3 rounded-xl border bg-card p-3">
          <Waveform seed={7} count={36} progress={progress} className="flex-1" />
          <input
            type="range"
            min={0}
            max={100}
            value={volume}
            onChange={(e) => onVolumeChange(Number(e.target.value))}
            aria-label="Fon musiqasi balandligi"
            className="w-24 accent-primary"
          />
        </div>
      )}
    </section>
  )
}
