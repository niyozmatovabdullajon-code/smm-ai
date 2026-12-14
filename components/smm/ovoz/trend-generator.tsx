'use client'

import { useState, useTransition } from 'react'
import { Copy, Loader2, Sparkles } from 'lucide-react'
import { NICHES, type NicheId } from '@/lib/smm-data'
import { useSmm } from '@/lib/smm-store'
import { generateTrends, type TrendIdea } from '@/app/ai-actions'
import { Panel, Segmented, copyText } from '../ui'

export function TrendGenerator() {
  const { brand, consumeLimit, addBonus, notify, setView } = useSmm()
  const [niche, setNiche] = useState<NicheId>('oquv')
  const [ideas, setIdeas] = useState<TrendIdea[]>([])
  const [pending, startTransition] = useTransition()

  const run = () => {
    if (!consumeLimit()) {
      notify('Limit tugadi · hisobni to‘ldiring')
      return setView('pricing')
    }
    startTransition(async () => {
      const result = await generateTrends({ niche, brand })
      if (result.ok) setIdeas(result.data)
      else {
        addBonus(1)
        notify(result.error)
      }
    })
  }

  const copy = async (idea: TrendIdea) => {
    const text = `${idea.title}\n\nHook: ${idea.hook}\n\n${idea.shots.join('\n')}\n\nCTA: ${idea.cta}`
    notify((await copyText(text)) ? 'Ssenariy nusxalandi' : 'Nusxalab bo‘lmadi')
  }

  return (
    <Panel title="O‘zbekcha Trend & G‘oya Generator">
      <Segmented options={NICHES} value={niche} onChange={setNiche} label="Biznes yo‘nalishi" />
      <button
        type="button"
        onClick={run}
        disabled={pending}
        className="flex items-center justify-center gap-2 rounded-xl bg-cta py-3 text-sm font-semibold text-cta-foreground disabled:opacity-60"
      >
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Sparkles className="size-4" aria-hidden />}
        {pending ? 'G‘oyalar tayyorlanmoqda…' : '3 ta viral 15s ssenariy · 1 limit'}
      </button>

      {ideas.length > 0 && (
        <ol className="flex flex-col gap-3">
          {ideas.map((idea) => (
            <li key={idea.title} className="flex flex-col gap-2 rounded-xl border bg-background p-3">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-bold leading-snug">{idea.title}</h3>
                <button
                  type="button"
                  onClick={() => copy(idea)}
                  aria-label={`${idea.title} ssenariysini nusxalash`}
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <Copy className="size-4" />
                </button>
              </div>
              <p className="rounded-lg bg-cta/10 px-3 py-2 text-sm font-semibold text-cta">
                <span className="sr-only">1-soniyadagi hook: </span>
                {idea.hook}
              </p>
              <div className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-muted-foreground">Kadr rejasi</span>
                <ul className="flex flex-col gap-1 text-sm leading-relaxed">
                  {idea.shots.map((shot) => (
                    <li key={shot} className="font-mono text-xs leading-relaxed">
                      {shot}
                    </li>
                  ))}
                </ul>
              </div>
              <p className="text-sm">
                <span className="font-semibold text-primary">CTA: </span>
                {idea.cta}
              </p>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  )
}
