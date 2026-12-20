'use client'

import { ChevronRight, FileText } from 'lucide-react'
import { draftTitle, type PostDraft } from '@/lib/post-drafts'
import { useSmm } from '@/lib/smm-store'

export function DraftLink({ draft }: { draft: PostDraft }) {
  const { openDraft } = useSmm()
  return (
    <button
      type="button"
      onClick={() => openDraft(draft.id)}
      className="flex w-full items-center gap-3 rounded-xl border bg-card p-3 text-left hover:border-primary/40"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
        <FileText className="size-5" aria-hidden />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-semibold">{draftTitle(draft)}</span>
        <span className="text-xs text-muted-foreground">{draft.content ? 'Telegram · Reels · Sotuv' : 'Qoralama'}</span>
      </span>
      <ChevronRight className="size-4 shrink-0" aria-hidden />
    </button>
  )
}

export function ProjectsView() {
  const { projects, openDraft } = useSmm()

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Loyihalar</h1>
        <button type="button" onClick={() => openDraft()} className="rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground">
          + Yangi post
        </button>
      </div>
      <p className="text-sm text-muted-foreground">Qoralamalar shu seansda saqlanadi. Sahifani yangilashdan oldin kerakli matnni nusxalang.</p>
      {projects.length === 0 ? (
        <p className="rounded-2xl border border-dashed bg-card p-10 text-center text-sm text-muted-foreground">Hozircha qoralama yo‘q.</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {projects.map((draft) => (
            <li key={draft.id} className="min-w-0">
              <DraftLink draft={draft} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
