'use client'

import { useState, useTransition } from 'react'
import { Loader2, Phone, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'
import { LEAD_STATUS_LABEL, type LeadStatus } from '@/lib/smm-data'
import { useSmm } from '@/lib/smm-store'
import { generateLeadSummary } from '@/app/ai-actions'
import { Panel, Segmented } from '../ui'

type Lead = { id: string; name: string; phone: string; source: string; status: LeadStatus; note: string; time: string }

const SEED: Lead[] = [
  { id: 'l1', name: 'Madina Rahimova', phone: '+998 93 412 08 77', source: 'Reels: IELTS 7.5 sirri', status: 'yangi', note: 'Kechki guruh so‘radi', time: '09:14' },
  { id: 'l2', name: 'Sardor Tursunov', phone: '+998 90 551 23 40', source: 'Reels: Bepul sinov darsi', status: 'boglanildi', note: 'Shanba kuni keladi', time: '10:02' },
  { id: 'l3', name: 'Gulnoza Karimova', phone: '+998 97 300 11 92', source: 'Reels: Bepul sinov darsi', status: 'sotib_oldi', note: '3 oylik to‘ladi', time: '11:30' },
  { id: 'l4', name: 'Javohir Ergashev', phone: '+998 99 874 65 10', source: 'Reels: Grammatika 60s', status: 'yangi', note: 'Narx so‘radi', time: '13:45' },
  { id: 'l5', name: 'Nilufar Saidova', phone: '+998 88 129 44 03', source: 'Reels: IELTS 7.5 sirri', status: 'boglanildi', note: 'Bolasi uchun', time: '15:20' },
]

const STATUS_STYLE: Record<LeadStatus, string> = {
  yangi: 'bg-cta/15 text-cta',
  boglanildi: 'bg-primary/10 text-primary',
  sotib_oldi: 'bg-success/15 text-success',
}

const STATUS_ORDER: LeadStatus[] = ['yangi', 'boglanildi', 'sotib_oldi']

const FILTERS = [{ id: 'all', label: 'Barchasi' }, ...STATUS_ORDER.map((id) => ({ id, label: LEAD_STATUS_LABEL[id] }))] as const

export function LeadsCrm() {
  const { notify } = useSmm()
  const [leads, setLeads] = useState(SEED)
  const [filter, setFilter] = useState<'all' | LeadStatus>('all')
  const [summary, setSummary] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const counts = STATUS_ORDER.map((s) => leads.filter((l) => l.status === s).length)
  const conversion = Math.round((counts[2] / leads.length) * 100)
  const visible = filter === 'all' ? leads : leads.filter((l) => l.status === filter)

  const cycle = (id: string) =>
    setLeads((list) => list.map((l) => (l.id === id ? { ...l, status: STATUS_ORDER[(STATUS_ORDER.indexOf(l.status) + 1) % 3] } : l)))

  const summarize = () =>
    startTransition(async () => {
      const result = await generateLeadSummary({ leads: leads.map(({ name, source, status, note }) => ({ name, source, status, note })) })
      if (result.ok) setSummary(result.data)
      else notify(result.error)
    })

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <section aria-labelledby="xulosa" className="flex flex-col gap-3 rounded-2xl bg-primary p-4 text-primary-foreground">
        <div className="flex items-center justify-between gap-2">
          <h2 id="xulosa" className="flex items-center gap-2 text-sm font-bold">
            <Sparkles className="size-4" aria-hidden />
            Kunlik AI Xulosa
          </h2>
          <button
            type="button"
            onClick={summarize}
            disabled={pending}
            className="flex items-center gap-1.5 rounded-lg bg-primary-foreground/15 px-3 py-1.5 text-xs font-semibold hover:bg-primary-foreground/25 disabled:opacity-60"
          >
            {pending && <Loader2 className="size-3.5 animate-spin" aria-hidden />}
            {summary ? 'Yangilash' : 'AI tahlil'}
          </button>
        </div>
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
          {[
            ['Jami', leads.length],
            ['Yangi', counts[0]],
            ['Sotuv', counts[2]],
            ['Konversiya', `${conversion}%`],
          ].map(([label, value]) => (
            <div key={label} className="flex flex-col rounded-xl bg-primary-foreground/10 py-2">
              <dt className="order-2 text-xs">{label}</dt>
              <dd className="order-1 font-heading text-lg font-bold">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-pretty text-sm leading-relaxed opacity-90" aria-live="polite">
          {summary ??
            `Bugun ${leads.length} ta mijoz Reels orqali raqam qoldirdi. ${counts[0]} tasi hali bog‘lanilmagan — ularga birinchi bo‘lib qo‘ng‘iroq qiling.`}
        </p>
      </section>

      <Panel title="Mijozlar (CRM)">
        <Segmented options={FILTERS} value={filter} onChange={setFilter} label="Holat bo‘yicha filtr" />
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Mijozlar jadvali">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr className="border-b">
                <th scope="col" className="py-2 pr-3 font-semibold">Ism</th>
                <th scope="col" className="py-2 pr-3 font-semibold">Telefon</th>
                <th scope="col" className="py-2 pr-3 font-semibold">Manba Reels</th>
                <th scope="col" className="py-2 font-semibold">Holat</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {visible.map((lead) => (
                <tr key={lead.id}>
                  <td className="py-3 pr-3">
                    <div className="flex flex-col">
                      <span className="font-semibold">{lead.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {lead.time} · {lead.note}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 pr-3">
                    <a href={`tel:${lead.phone.replace(/\s/g, '')}`} className="flex items-center gap-1.5 whitespace-nowrap font-mono text-xs hover:text-primary">
                      <Phone className="size-3.5" aria-hidden />
                      {lead.phone}
                    </a>
                  </td>
                  <td className="py-3 pr-3 text-xs text-muted-foreground">{lead.source.replace('Reels: ', '')}</td>
                  <td className="py-3">
                    <button
                      type="button"
                      onClick={() => cycle(lead.id)}
                      aria-label={`${lead.name}: holat ${LEAD_STATUS_LABEL[lead.status]}. O‘zgartirish`}
                      className={cn('whitespace-nowrap rounded-md px-2 py-1 text-xs font-semibold', STATUS_STYLE[lead.status])}
                    >
                      {LEAD_STATUS_LABEL[lead.status]}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted-foreground">Holatni o‘zgartirish uchun belgini bosing</p>
      </Panel>
    </div>
  )
}
