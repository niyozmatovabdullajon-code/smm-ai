'use client'

import { Moon, Sun, Zap } from 'lucide-react'
import { useSmm } from '@/lib/smm-store'
import { BrandSwitcher } from './brand-switcher'

export function AppHeader() {
  const { dark, toggleDark, limits, setView } = useSmm()
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b bg-card/95 px-2 py-2 backdrop-blur md:px-8">
      <BrandSwitcher />
      <div className="flex shrink-0 items-center gap-1">
        <button type="button" onClick={() => setView('pricing')} aria-label={`AI limiti: ${limits}. Tariflar`} className="flex min-h-[64px] min-w-16 items-center">
          <span className="flex items-center gap-1.5 rounded-2xl bg-accent px-2 py-2 text-lg font-semibold text-accent-foreground">
            <Zap className="size-5" aria-hidden />{limits} limit
          </span>
        </button>
        <button type="button" onClick={toggleDark} aria-label={dark ? 'Kunduzgi rejim' : 'Kechki rejim'}
          className="grid size-16 place-items-center rounded-2xl hover:bg-muted">
          {dark ? <Sun size={24} /> : <Moon size={24} />}
        </button>
      </div>
    </header>
  )
}
