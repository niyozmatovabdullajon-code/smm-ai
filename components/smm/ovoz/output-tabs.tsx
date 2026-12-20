'use client'

import { QuickEditor } from './quick-editor'

import { Copy } from 'lucide-react'
import { Speech } from './speech'
import { useSmm } from '@/lib/smm-store'
import type { GeneratedContent } from '@/app/ai-actions'
import { Panel, Segmented, copyText, inputClass } from '../ui'

type Tab = keyof GeneratedContent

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
  tab,
  onTabChange,
  onChange,
  onCopied,
}: {
  content: GeneratedContent
  tab: Tab
  onTabChange: (tab: Tab) => void
  onChange: (content: GeneratedContent) => void
  onCopied: (ok: boolean) => void
}) {
  const { setView } = useSmm()
  return (
    <Panel title="AI natijalari · 3 tasi birdan">
      <Segmented options={TABS} value={tab} onChange={onTabChange} label="Natija turi" />

      {tab === 'telegram' && (
        <QuickEditor
          aria-label="Telegram post matni"
          value={content.telegram}
          onValue={(text) => onChange({ ...content, telegram: text })}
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
              Reels ssenariysi
            </label>
            <QuickEditor
              id="reels-caption"
              value={content.reels.caption}
              onValue={(text) => onChange({ ...content, reels: { ...content.reels, caption: text } })}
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
        <QuickEditor
          aria-label="Sotuv posti matni"
          value={content.sales}
          onValue={(text) => onChange({ ...content, sales: text })}
          rows={10}
          className={inputClass + ' resize-y leading-relaxed'}
        />
      )}

      <Speech text={asText(content, tab)} />
      {tab === 'telegram' && <button type="button" className="rounded-xl border p-3 text-sm font-semibold text-primary" onClick={() => setView('tg')}>
        Telegram studiyasiga o‘tish
      </button>}
      <button
        type="button"
        onClick={async () => onCopied(await copyText(asText(content, tab)))}
        className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground"
      >
        <Copy className="size-4" aria-hidden />
        Nusxalash
      </button>
    </Panel>
  )
}
