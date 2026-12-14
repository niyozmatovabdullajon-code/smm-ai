'use client'

import { useState } from 'react'
import { Copy, Send } from 'lucide-react'
import type { GeneratedContent } from '@/app/ai-actions'
import { Panel, Segmented, copyText, inputClass } from '../ui'

type Tab = 'telegram' | 'reels' | 'sales'

const TABS = [
  { id: 'telegram', label: 'Telegram Post' },
  { id: 'reels', label: 'Instagram Reels' },
  { id: 'sales', label: 'Sotuv (AIDA)' },
] as const

const asText = (content: GeneratedContent, tab: Tab) =>
  tab === 'telegram'
    ? content.telegram
    : tab === 'sales'
      ? content.sales
      : `${content.reels.hook}\n\n${content.reels.caption}\n\n${content.reels.hashtags.join(' ')}`

export function OutputTabs({
  content,
  onChange,
  onSend,
  onCopied,
}: {
  content: GeneratedContent
  onChange: (content: GeneratedContent) => void
  onSend: (text: string) => void
  onCopied: (ok: boolean) => void
}) {
  const [tab, setTab] = useState<Tab>('telegram')

  return (
    <Panel title="AI natijalari · 3 tasi birdan">
      <Segmented options={TABS} value={tab} onChange={setTab} label="Natija turi" />

      {tab === 'telegram' && (
        <textarea
          aria-label="Telegram post matni"
          value={content.telegram}
          onChange={(e) => onChange({ ...content, telegram: e.target.value })}
          rows={10}
          className={inputClass + ' resize-y leading-relaxed'}
        />
      )}

      {tab === 'reels' && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="reels-hook" className="text-xs font-semibold text-cta">
              Hook · 1-soniya
            </label>
            <input
              id="reels-hook"
              value={content.reels.hook}
              onChange={(e) => onChange({ ...content, reels: { ...content.reels, hook: e.target.value } })}
              className={inputClass + ' font-semibold'}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="reels-caption" className="text-xs font-semibold text-muted-foreground">
              Caption
            </label>
            <textarea
              id="reels-caption"
              value={content.reels.caption}
              onChange={(e) => onChange({ ...content, reels: { ...content.reels, caption: e.target.value } })}
              rows={4}
              className={inputClass + ' resize-y leading-relaxed'}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="reels-tags" className="text-xs font-semibold text-muted-foreground">
              Heshteglar
            </label>
            <input
              id="reels-tags"
              value={content.reels.hashtags.join(' ')}
              onChange={(e) => onChange({ ...content, reels: { ...content.reels, hashtags: e.target.value.split(/\s+/) } })}
              className={inputClass + ' text-primary'}
            />
          </div>
        </div>
      )}

      {tab === 'sales' && (
        <textarea
          aria-label="Sotuv posti matni"
          value={content.sales}
          onChange={(e) => onChange({ ...content, sales: e.target.value })}
          rows={10}
          className={inputClass + ' resize-y leading-relaxed'}
        />
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onSend(asText(content, tab))}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground"
        >
          <Send className="size-4" aria-hidden />
          Telegram kanalga yuborish
        </button>
        <button
          type="button"
          onClick={async () => onCopied(await copyText(asText(content, tab)))}
          className="flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold hover:bg-muted"
        >
          <Copy className="size-4" aria-hidden />
          Nusxalash
        </button>
      </div>
    </Panel>
  )
}
