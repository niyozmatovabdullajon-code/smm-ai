'use client'

import Image from 'next/image'
import { Check } from 'lucide-react'
import { SERVICES } from '@/lib/smm-data'
import { useSmm } from '@/lib/smm-store'

export function ServiceDetail() {
  const { activeService, setView, notify } = useSmm()
  const service = SERVICES.find((s) => s.id === activeService)
  if (!service) return null

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <div className="flex items-center gap-4 rounded-2xl border bg-card p-5">
        <Image src={service.icon || '/placeholder.svg'} alt="" width={80} height={80} className="size-20 object-contain mix-blend-multiply dark:mix-blend-normal" />
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold">{service.title}</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">{service.description}</p>
        </div>
      </div>
      <ul className="flex flex-col gap-2">
        {service.features.map((feature) => (
          <li key={feature} className="flex items-center gap-3 rounded-xl border bg-card p-3 text-sm">
            <span className="flex size-6 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <Check className="size-3.5" aria-hidden />
            </span>
            {feature}
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-2 rounded-2xl bg-accent p-4 text-sm text-accent-foreground">
        <p className="font-semibold">Tez orada ishga tushadi</p>
        <p className="leading-relaxed">Bu xizmat Pro Biznes va VIP tariflarida birinchi bo‘lib ochiladi.</p>
      </div>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => notify('Ishga tushganda sizga xabar beramiz')}
          className="flex-1 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground"
        >
          Xabar berish
        </button>
        <button type="button" onClick={() => setView('pricing')} className="flex-1 rounded-xl border bg-card py-3 text-sm font-semibold">
          Tariflarni ko‘rish
        </button>
      </div>
    </div>
  )
}
