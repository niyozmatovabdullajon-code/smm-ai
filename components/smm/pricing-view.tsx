'use client'

import { useState } from 'react'
import { Check, ShieldCheck } from 'lucide-react'
import { statusLabel } from '@/lib/service-status'
import { cn } from '@/lib/utils'
import { PLANS, formatSum } from '@/lib/smm-data'
import { useSmm } from '@/lib/smm-store'
import { AdminGate } from './admin-gate'

export function PricingView() {
  const { planId } = useSmm()
  const [adminOpen, setAdminOpen] = useState(false)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold">Tariflar</h1>
          <p className="text-sm text-muted-foreground">Click va Payme · {statusLabel('payment')}. Hozircha tariflarni solishtirishingiz mumkin.</p>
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
              <span className="rounded-xl bg-muted px-3 py-2.5 text-center text-sm font-semibold text-muted-foreground">
                {current ? 'Joriy tarif' : 'Tez kunda'}
              </span>
            </li>
          )
        })}
      </ul>

      {adminOpen && <AdminGate onClose={() => setAdminOpen(false)} />}
    </div>
  )
}
