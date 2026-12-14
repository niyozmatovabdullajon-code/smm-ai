'use client'

import { Bell, ChevronLeft, Moon, Sun } from 'lucide-react'
import { useSmm } from '@/lib/smm-store'

export function AppHeader() {
  const { view, setView, dark, toggleDark, notify } = useSmm()
  const inTool = ['video', 'ovoz', 'tg', 'insta', 'service'].includes(view)

  return (
    <header className="sticky top-0 z-40 flex items-center justify-between border-b bg-background/90 px-4 py-3 backdrop-blur md:rounded-t-3xl md:px-8">
      {inTool ? (
        <button
          type="button"
          onClick={() => setView('home')}
          className="flex items-center gap-1 rounded-lg py-1 pr-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-5" aria-hidden />
          Orqaga
        </button>
      ) : (
        <button type="button" onClick={() => setView('home')} className="font-heading text-2xl font-extrabold tracking-tight text-primary">
          SMM.AI
        </button>
      )}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={toggleDark}
          aria-label={dark ? 'Kunduzgi rejim' : 'Kechki rejim'}
          className="flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
        </button>
        <button
          type="button"
          onClick={() => notify('Yangi bildirishnomalar yo‘q')}
          aria-label="Bildirishnomalar"
          className="relative flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <Bell className="size-5" />
          <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-cta" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => setView('profile')}
          aria-label="Profil"
          className="ml-1 flex size-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground"
        >
          JA
        </button>
      </div>
    </header>
  )
}
