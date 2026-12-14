'use client'

import { Plus, Scissors, X } from 'lucide-react'
import { formatTime } from './video-preview'

export function TimelineLayers({
  intro,
  outro,
  mainLength,
  trimStart,
  trimEnd,
  fullLength,
  onToggleIntro,
  onToggleOutro,
  onTrim,
}: {
  intro: boolean
  outro: boolean
  mainLength: number
  trimStart: number
  trimEnd: number
  fullLength: number
  onToggleIntro: () => void
  onToggleOutro: () => void
  onTrim: (start: number, end: number) => void
}) {
  return (
    <section aria-labelledby="qatlamlar" className="flex flex-col gap-3">
      <h3 id="qatlamlar" className="text-sm font-bold">
        Video qatlamlari
      </h3>
      <div className="flex items-stretch gap-1.5">
        <LayerToggle active={intro} label="Intro (0:05)" onClick={onToggleIntro} className="bg-layer-intro" />
        <div className="flex min-w-0 flex-1 items-center justify-center truncate rounded-lg border border-primary/30 bg-accent px-2 py-2 text-xs font-semibold text-accent-foreground">
          Asosiy ({formatTime(mainLength)})
        </div>
        <LayerToggle active={outro} label="Outro (0:08)" onClick={onToggleOutro} className="bg-layer-outro" />
      </div>
      <div className="flex flex-col gap-2 rounded-xl border bg-card p-3">
        <div className="flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 font-semibold">
            <Scissors className="size-3.5" aria-hidden />
            Kesish
          </span>
          <span className="font-mono text-muted-foreground">
            {formatTime(trimStart)} – {formatTime(trimEnd)}
          </span>
        </div>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="w-12">Boshi</span>
          <input
            type="range"
            min={0}
            max={fullLength}
            step={0.5}
            value={trimStart}
            onChange={(e) => onTrim(Math.min(Number(e.target.value), trimEnd - 1), trimEnd)}
            className="flex-1 accent-primary"
          />
        </label>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="w-12">Oxiri</span>
          <input
            type="range"
            min={0}
            max={fullLength}
            step={0.5}
            value={trimEnd}
            onChange={(e) => onTrim(trimStart, Math.max(Number(e.target.value), trimStart + 1))}
            className="flex-1 accent-primary"
          />
        </label>
      </div>
    </section>
  )
}

function LayerToggle({ active, label, onClick, className }: { active: boolean; label: string; onClick: () => void; className: string }) {
  if (!active)
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`${label.split(' ')[0]} qo‘shish`}
        className="flex size-9 shrink-0 items-center justify-center self-center rounded-lg border border-dashed text-muted-foreground hover:border-primary hover:text-primary"
      >
        <Plus className="size-4" />
      </button>
    )
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label.split(' ')[0]} olib tashlash`}
      className={`flex shrink-0 items-center gap-1 rounded-lg border px-2 py-2 text-xs font-semibold text-foreground ${className}`}
    >
      {label}
      <X className="size-3" aria-hidden />
    </button>
  )
}
