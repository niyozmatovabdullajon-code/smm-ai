'use client'

import { FolderUp, Glasses, Mic } from 'lucide-react'
import { cn } from '@/lib/utils'

export type InputMode = 'glasses' | 'gallery' | 'text'

const MODES: { id: InputMode; label: string; icon: typeof Glasses }[] = [
  { id: 'glasses', label: 'Ko‘zoynak Jonli', icon: Glasses },
  { id: 'gallery', label: 'Galereyadan', icon: FolderUp },
  { id: 'text', label: 'Matndan / Ovozdan', icon: Mic },
]

export function InputModes({ mode, onChange }: { mode: InputMode; onChange: (mode: InputMode) => void }) {
  return (
    <div role="tablist" aria-label="Video manbasi" className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
      {MODES.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={mode === id}
          onClick={() => onChange(id)}
          className={cn(
            'flex flex-col items-center gap-1 rounded-lg px-2 py-2 text-xs font-semibold transition-colors sm:flex-row sm:justify-center',
            mode === id ? 'bg-card text-primary shadow-sm' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <Icon className="size-4" aria-hidden />
          {label}
        </button>
      ))}
    </div>
  )
}
