'use client'

import { useState } from 'react'
import { Check, Pencil, Plus, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Subtitle } from '@/lib/smm-data'
import { formatTime } from './video-preview'

const NEXT_TONE = { undefined: 'yellow', yellow: 'red', red: undefined } as const

export function SubtitleEditor({
  subtitles,
  activeId,
  emphasis,
  onChange,
  onSeek,
}: {
  subtitles: Subtitle[]
  activeId: string | null
  emphasis: boolean
  onChange: (subtitles: Subtitle[]) => void
  onSeek: (t: number) => void
}) {
  const [editing, setEditing] = useState<string | null>(null)

  const update = (id: string, patch: Partial<Subtitle>) => onChange(subtitles.map((s) => (s.id === id ? { ...s, ...patch } : s)))

  const toggleWord = (subtitle: Subtitle, index: number) => {
    const current = subtitle.highlights[index]
    const next = NEXT_TONE[String(current) as keyof typeof NEXT_TONE]
    const highlights = { ...subtitle.highlights }
    if (next) highlights[index] = next
    else delete highlights[index]
    update(subtitle.id, { highlights })
  }

  const add = () => {
    const last = subtitles.at(-1)
    onChange([...subtitles, { id: crypto.randomUUID(), start: last ? last.start + 5 : 0, text: 'Yangi subtitr', highlights: {} }])
  }

  return (
    <section aria-labelledby="subtitrlar" className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 id="subtitrlar" className="text-sm font-bold">
          AI Subtitrlar
        </h3>
        {emphasis && <span className="text-xs text-muted-foreground">So‘zni bosib urg‘u bering</span>}
      </div>
      <ul className="flex flex-col gap-2">
        {subtitles.map((subtitle) => {
          const isEditing = editing === subtitle.id
          return (
            <li
              key={subtitle.id}
              className={cn('flex items-center gap-2 rounded-xl border bg-card p-2', activeId === subtitle.id && 'border-primary ring-1 ring-primary')}
            >
              <button
                type="button"
                onClick={() => onSeek(subtitle.start)}
                className="shrink-0 rounded-md bg-muted px-1.5 py-1 font-mono text-xs text-muted-foreground hover:text-foreground"
                aria-label={`${formatTime(subtitle.start)} ga o‘tish`}
              >
                [{formatTime(subtitle.start)}]
              </button>
              {isEditing ? (
                <input
                  autoFocus
                  value={subtitle.text}
                  aria-label="Subtitr matni"
                  onChange={(e) => update(subtitle.id, { text: e.target.value.slice(0, 120), highlights: {} })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) setEditing(null)
                  }}
                  className="min-w-0 flex-1 rounded-md border bg-background px-2 py-1 text-sm outline-none focus:border-primary"
                />
              ) : (
                <p className="min-w-0 flex-1 text-sm leading-relaxed">
                  {subtitle.text.split(' ').map((word, i) => {
                    const tone = subtitle.highlights[i]
                    return emphasis ? (
                      <button
                        key={i}
                        type="button"
                        onClick={() => toggleWord(subtitle, i)}
                        className={cn(
                          'mr-1 rounded px-0.5',
                          tone === 'yellow' && 'bg-highlight/30 font-bold',
                          tone === 'red' && 'bg-cta/20 font-bold text-cta',
                        )}
                      >
                        {word}
                      </button>
                    ) : (
                      <span key={i}>{word} </span>
                    )
                  })}
                </p>
              )}
              <button
                type="button"
                onClick={() => setEditing(isEditing ? null : subtitle.id)}
                aria-label={isEditing ? 'Saqlash' : 'Tahrirlash'}
                className="shrink-0 rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                {isEditing ? <Check className="size-4" /> : <Pencil className="size-4" />}
              </button>
              <button
                type="button"
                onClick={() => onChange(subtitles.filter((s) => s.id !== subtitle.id))}
                aria-label="O‘chirish"
                className="shrink-0 rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          )
        })}
      </ul>
      <button type="button" onClick={add} className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed py-2 text-xs font-semibold text-muted-foreground hover:text-foreground">
        <Plus className="size-3.5" aria-hidden />
        Subtitr qo‘shish
      </button>
    </section>
  )
}
