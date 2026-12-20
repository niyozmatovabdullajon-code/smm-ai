'use client'

import { AudioLines, Clapperboard, MessagesSquare, Send, Sparkles } from 'lucide-react'
import { useSmm, type View } from '@/lib/smm-store'
import { ITEMS } from './bottom-nav'

const tools = [
  { view: 'ovoz', label: 'Ovozdan post', icon: AudioLines },
  { view: 'video', label: 'Video studiya', icon: Clapperboard },
  { view: 'tg', label: 'Telegram', icon: Send },
  { view: 'insta', label: 'Instagram CRM', icon: MessagesSquare },
] as const

export function SideNav() {
  const { view, setView } = useSmm()
  function item({ view: id, label, icon: Icon }: { view: View; label: string; icon: typeof Send }) {
    return (
      <button key={id} onClick={() => setView(id)} aria-current={view === id ? 'page' : undefined}
        className="flex min-h-[64px] w-full items-center gap-3 rounded-2xl px-3 text-lg font-semibold text-muted-foreground hover:bg-muted aria-[current]:bg-accent aria-[current]:font-semibold aria-[current]:text-accent-foreground">
        <Icon size={22} className="shrink-0 text-primary" aria-hidden />{label}
      </button>
    )
  }
  return (
    <nav aria-label="Yon menyu" className="sticky top-0 hidden h-dvh overflow-y-auto border-r bg-card px-4 py-5 md:block">
      <div className="mb-5 flex items-center gap-2 px-2 font-heading text-xl font-extrabold tracking-tight">
        <span className="grid size-8 place-items-center rounded-2xl bg-primary text-primary-foreground"><Sparkles size={19} /></span>SMMchi
      </div>
      {ITEMS.map(item)}
      <p className="mt-8 mb-2 px-3 text-lg font-semibold tracking-wider text-muted-foreground uppercase">Vositalar</p>
      {tools.map(item)}
    </nav>
  )
}
