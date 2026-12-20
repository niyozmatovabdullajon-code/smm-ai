'use client'

import { CreditCard, Folder, Home, User } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSmm, type View } from '@/lib/smm-store'

export const ITEMS: { view: View; label: string; icon: typeof Home }[] = [
  { view: 'home', label: 'Asosiy', icon: Home },
  { view: 'projects', label: 'Loyihalar', icon: Folder },
  { view: 'pricing', label: 'Tariflar', icon: CreditCard },
  { view: 'profile', label: 'Profil', icon: User },
]

export function BottomNav() {
  const { view, setView } = useSmm()
  const activeView = ['video', 'ovoz', 'tg', 'insta', 'service'].includes(view) ? 'home' : view

  return (
    <nav
      aria-label="Asosiy navigatsiya"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full border-t bg-card/95 backdrop-blur md:hidden"
    >
      <ul className="flex items-stretch justify-around px-0 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2">
        {ITEMS.map(({ view: target, label, icon: Icon }) => {
          const active = activeView === target
          return (
            <li key={target} className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setView(target)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex w-full flex-col items-center gap-1 min-h-[64px] rounded-2xl py-1 text-lg max-[360px]:text-base font-semibold transition-colors',
                  active ? 'text-accent-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <span className={cn('flex h-7 w-12 items-center justify-center rounded-full', active && 'bg-accent')}>
                  <Icon className="size-6" aria-hidden />
                </span>
                {label}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
