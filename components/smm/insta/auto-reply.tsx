'use client'

import { useState } from 'react'
import { ArrowDown, MessageCircle, Plus, Send, Trash2 } from 'lucide-react'
import { useSmm } from '@/lib/smm-store'
import { Panel, inputClass } from '../ui'
import { Switch } from '../profile-view'

type Rule = { id: string; keyword: string; comment: string; direct: string }

export function AutoReply() {
  const { notify } = useSmm()
  const [enabled, setEnabled] = useState(true)
  const [askPhone, setAskPhone] = useState(true)
  const [rules, setRules] = useState<Rule[]>([
    { id: 'r1', keyword: '+', comment: 'Directga yozdik ✓', direct: 'Assalomu alaykum! Kurs haqida batafsil yuboraman. Telefon raqamingizni qoldiring (+998…)' },
    { id: 'r2', keyword: 'narx', comment: 'Narxlarni Directga yubordik', direct: 'Narxlar ro‘yxati: Ingliz tili (3 oy) — 450 000 so‘m. Bepul sinov darsiga yozilasizmi?' },
  ])
  const [keyword, setKeyword] = useState('')

  const update = (id: string, patch: Partial<Rule>) => setRules((list) => list.map((r) => (r.id === id ? { ...r, ...patch } : r)))

  const add = () => {
    const value = keyword.trim().toLowerCase()
    if (!value) return
    if (rules.some((r) => r.keyword === value)) return notify('Bu kalit so‘z allaqachon bor')
    setRules((list) => [...list, { id: crypto.randomUUID(), keyword: value, comment: 'Directga yozdik', direct: 'Assalomu alaykum! Qanday yordam bera olaman?' }])
    setKeyword('')
  }

  return (
    <Panel>
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col">
          <span id="ar-on" className="text-sm font-bold">
            24/7 AI Avto-javob
          </span>
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className={`size-1.5 rounded-full ${enabled ? 'bg-success' : 'bg-muted-foreground'}`} aria-hidden />
            {enabled ? 'Faol · Reels izohlari va Direct' : 'O‘chirilgan'}
          </span>
        </div>
        <Switch checked={enabled} onChange={() => setEnabled((v) => !v)} labelledBy="ar-on" />
      </div>

      <ul className={`flex flex-col gap-2 ${enabled ? '' : 'opacity-50'}`}>
        {rules.map((rule) => (
          <li key={rule.id} className="flex flex-col gap-2 rounded-xl border bg-background p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                Izohda <span className="rounded-md bg-primary/10 px-1.5 py-0.5 font-mono font-bold text-primary">{rule.keyword}</span> yozilsa
              </span>
              <button
                type="button"
                onClick={() => setRules((list) => list.filter((r) => r.id !== rule.id))}
                aria-label={`${rule.keyword} qoidasini o‘chirish`}
                className="flex size-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-2">
              <MessageCircle className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <input aria-label="Izohga javob" value={rule.comment} onChange={(e) => update(rule.id, { comment: e.target.value })} className={inputClass + ' py-2'} />
            </div>
            <ArrowDown className="ml-1 size-3.5 text-muted-foreground" aria-hidden />
            <div className="flex items-start gap-2">
              <Send className="mt-2.5 size-4 shrink-0 text-primary" aria-hidden />
              <textarea
                aria-label="Directdagi xabar"
                value={rule.direct}
                onChange={(e) => update(rule.id, { direct: e.target.value })}
                rows={2}
                className={inputClass + ' resize-y py-2 leading-relaxed'}
              />
            </div>
          </li>
        ))}
      </ul>

      <div className="flex gap-2">
        <input
          aria-label="Yangi kalit so‘z"
          placeholder="Kalit so‘z: masalan “manzil”"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) add()
          }}
          className={inputClass}
        />
        <button type="button" onClick={add} aria-label="Qoida qo‘shish" className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Plus className="size-5" />
        </button>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-xl bg-muted p-3">
        <div className="flex flex-col">
          <span id="ar-phone" className="text-sm font-semibold">
            Telefon raqamini so‘rash
          </span>
          <span className="text-xs text-muted-foreground">AI suhbatni davom ettirib +998… raqamni CRMga yozadi</span>
        </div>
        <Switch checked={askPhone} onChange={() => setAskPhone((v) => !v)} labelledBy="ar-phone" />
      </div>
    </Panel>
  )
}
