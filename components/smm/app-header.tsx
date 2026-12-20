'use client'

import { Moon, Sun, Zap } from 'lucide-react'
import { useSmm } from '@/lib/smm-store'
import { BrandSwitcher } from './brand-switcher'

export function AppHeader() {
  const { dark, toggleDark, limits, setView } = useSmm()
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b bg-card/95 px-4 py-2.5 backdrop-blur md:px-8">
      <BrandSwitcher />
      <div className="flex shrink-0 items-center gap-1">
        <button type="button" onClick={() => setView('pricing')} aria-label={`AI limiti: ${limits}. Tariflar`} className="flex min-h-11 items-center">
          <span className="flex items-center gap-1.5 rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground">
            <Zap className="size-3.5" aria-hidden />{limits} limit
          </span>
        </button>
        <button type="button" onClick={toggleDark} aria-label={dark ? 'Kunduzgi rejim' : 'Kechki rejim'}
          className="grid size-11 place-items-center rounded-full hover:bg-muted">
          {dark ? <Sun size={19} /> : <Moon size={19} />}
        </button>
      </div>
    </header>
  )
}
