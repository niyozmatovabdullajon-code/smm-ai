'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import { Film, ImagePlus } from 'lucide-react'
import { useSmm, type Brand } from '@/lib/smm-store'
import { Field, Panel, inputClass } from '../ui'

const PHONE = /^\+998[\s-]?\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}$/

export function BrandProfile() {
  const { brand, updateBrand, notify } = useSmm()
  const [draft, setDraft] = useState<Brand>(brand)
  const logoRef = useRef<HTMLInputElement>(null)
  const set = (patch: Partial<Brand>) => setDraft((d) => ({ ...d, ...patch }))

  const save = (event: React.FormEvent) => {
    event.preventDefault()
    if (draft.phone.trim() && !PHONE.test(draft.phone.trim())) return notify('Telefon +998 XX XXX XX XX formatida bo‘lsin')
    const watermark = draft.watermark.trim().replace(/^@?/, '@')
    updateBrand({ ...draft, watermark })
    set({ watermark })
    notify('Brend profili saqlandi · AI endi undan foydalanadi')
  }

  const videoPicker = (key: 'introName' | 'outroName', label: string) => (
    <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed bg-background p-3 text-sm hover:border-primary">
      <Film className="size-4 shrink-0 text-primary" aria-hidden />
      <span className="min-w-0 flex-1 truncate">{draft[key] ?? label}</span>
      <input type="file" accept="video/*" className="sr-only" onChange={(e) => e.target.files?.[0] && set({ [key]: e.target.files[0].name })} />
    </label>
  )

  return (
    <Panel title="Brend Profili" action={<span className="text-xs text-muted-foreground">Bir marta sozlang</span>}>
      <form onSubmit={save} className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => logoRef.current?.click()}
            aria-label="Logo yuklash"
            className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed bg-background text-muted-foreground hover:border-primary hover:text-primary"
          >
            {draft.logoUrl ? <Image src={draft.logoUrl || '/placeholder.svg'} alt="Brend logosi" fill className="object-cover" /> : <ImagePlus className="size-6" />}
          </button>
          <input
            ref={logoRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (!file) return
              if (file.size > 2 * 1024 * 1024) return notify('Logo 2 MB dan kichik bo‘lsin')
              set({ logoUrl: URL.createObjectURL(file) })
            }}
          />
          <div className="flex-1">
            <Field label="Biznes nomi" htmlFor="b-name">
              <input id="b-name" value={draft.name} maxLength={120} onChange={(e) => set({ name: e.target.value })} className={inputClass} />
            </Field>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Field label="Auditoriya" htmlFor="b-audience">
            <input id="b-audience" value={draft.audience} maxLength={120} onChange={(e) => set({ audience: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Watermark @username" htmlFor="b-wm">
            <input id="b-wm" value={draft.watermark} maxLength={60} onChange={(e) => set({ watermark: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Telefon" htmlFor="b-phone">
            <input id="b-phone" type="tel" value={draft.phone} maxLength={20} onChange={(e) => set({ phone: e.target.value })} className={inputClass} />
          </Field>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-muted-foreground">Standart Intro / Outro video</span>
          <div className="grid grid-cols-2 gap-2">
            {videoPicker('introName', 'Intro yuklash')}
            {videoPicker('outroName', 'Outro yuklash')}
          </div>
        </div>

        <Field label="Narxlar ro‘yxati" htmlFor="b-price" hint="AI postlar va Direct javoblarida shu narxlarni ishlatadi">
          <textarea id="b-price" value={draft.priceList} maxLength={2000} rows={4} onChange={(e) => set({ priceList: e.target.value })} className={inputClass + ' resize-y leading-relaxed'} />
        </Field>

        <button type="submit" className="rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground">
          Saqlash
        </button>
      </form>
    </Panel>
  )
}
