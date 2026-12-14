'use client'

import { useState } from 'react'
import { Check, ShieldCheck } from 'lucide-react'
import { cn } from '@/lib/utils'
import { PLANS, formatSum, type Plan } from '@/lib/smm-data'
import { useSmm } from '@/lib/smm-store'
import { ReceiptModal } from './receipt-modal'
import { AdminGate } from './admin-gate'

export function PricingView() {
  const { planId, receipts, notify } = useSmm()
  const [selected, setSelected] = useState<Plan | null>(null)
  const [adminOpen, setAdminOpen] = useState(false)
  const myPending = receipts.filter((r) => r.user === '@siz' && r.status === 'pending')

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold">Tariflar</h1>
          <p className="text-sm text-muted-foreground">Click yoki Payme orqali to‘lang va chekni yuklang</p>
        </div>
        <button
          type="button"
          onClick={() => setAdminOpen(true)}
          className="flex items-center gap-1.5 rounded-lg border bg-card px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
        >
          <ShieldCheck className="size-4" aria-hidden />
          Admin
        </button>
      </div>

      {myPending.length > 0 && (
        <p role="status" className="rounded-xl bg-accent px-4 py-3 text-sm text-accent-foreground">
          {myPending.length} ta chekingiz admin tasdig‘ini kutmoqda.
        </p>
      )}

      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {PLANS.map((plan) => {
          const current = plan.id === planId
          return (
            <li
              key={plan.id}
              className={cn(
                'relative flex flex-col gap-5 rounded-2xl border bg-card p-5',
                plan.popular && 'border-2 border-primary shadow-lg shadow-primary/10',
              )}
            >
              {plan.popular && (
                <span className="absolute -top-3 left-5 rounded-md bg-cta px-2 py-0.5 text-[10px] font-bold tracking-wide text-cta-foreground">
                  OMMABOP
                </span>
              )}
              <div className="flex flex-col gap-1">
                <h2 className="text-lg font-bold">{plan.name}</h2>
                <p className="font-heading text-2xl font-extrabold">
                  {formatSum(plan.price)}
                  {plan.price > 0 && <span className="text-sm font-medium text-muted-foreground"> / oy</span>}
                </p>
                <span className="w-fit rounded-md bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground">{plan.limitLabel}</span>
              </div>
              <ul className="flex flex-1 flex-col gap-2">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm leading-relaxed">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                    {feature}
                  </li>
                ))}
              </ul>
              {plan.price === 0 ? (
                <button
                  type="button"
                  disabled={current}
                  onClick={() => notify('Start tarifi faol')}
                  className="rounded-xl border py-2.5 text-sm font-semibold disabled:opacity-60"
                >
                  {current ? 'Joriy tarif' : 'Bepul'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSelected(plan)}
                  className={cn(
                    'rounded-xl py-2.5 text-sm font-semibold',
                    plan.popular ? 'bg-cta text-cta-foreground' : 'bg-primary text-primary-foreground',
                  )}
                >
                  {current ? 'Uzaytirish' : 'Sotib olish'}
                </button>
              )}
            </li>
          )
        })}
      </ul>

      {selected && <ReceiptModal plan={selected} onClose={() => setSelected(null)} />}
      {adminOpen && <AdminGate onClose={() => setAdminOpen(false)} />}
    </div>
  )
}
