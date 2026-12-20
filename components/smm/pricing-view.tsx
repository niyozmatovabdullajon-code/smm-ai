'use client'

import { Check, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { ReceiptCleanupCard } from './profile/receipt-cleanup-card'
import { cn } from '@/lib/utils'
import { PLANS, formatSum } from '@/lib/smm-data'
import { useSmm } from '@/lib/smm-store'

export function PricingView({ onAdmin }: { onAdmin: () => void }) {
  const [planChoice, choose] = useState<string>()
  const { planId } = useSmm()

  return (
    <div className="cabinet flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold">Tariflar</h1>
          <p className="text-lg text-muted-foreground">
            Chekni administrator tekshiradi. Har bir tarif bir oylik limit qo‘shadi.
          </p>
        </div>
        <button
          type="button"
          onClick={onAdmin}
          className="flex items-center gap-1.5 min-h-[64px] rounded-2xl border bg-card px-3 py-2 text-lg font-semibold text-muted-foreground hover:text-foreground"
        >
          <ShieldCheck className="size-6" aria-hidden />
          Admin
        </button>
      </div>

      <ul className="grid gap-8 lg:grid-cols-2 xl:grid-cols-2">
        {PLANS.map((plan) => {
          const current = plan.id === planId
          return (
            <li
              key={plan.id}
              className={cn(
                'relative flex flex-col gap-5 rounded-2xl border bg-card p-6',
                plan.popular && 'border-2 border-primary shadow-lg shadow-primary/10',
              )}
            >
              {plan.popular && (
                <span className="absolute -top-4 left-5 rounded-md bg-cta px-2 py-0.5 text-2xl font-bold tracking-wide text-cta-foreground">
                  OMMABOP
                </span>
              )}
              <div className="flex flex-col gap-1">
                <h2 className="text-2xl font-bold">{plan.name}</h2>
                <p className="font-heading text-2xl font-extrabold">
                  {formatSum(plan.price)}
                  {plan.price > 0 && <span className="text-lg font-medium text-muted-foreground"> / oy</span>}
                </p>
                <span className="w-fit rounded-md bg-accent px-2 py-0.5 text-lg font-semibold text-accent-foreground">
                  {plan.limitLabel}
                </span>
              </div>
              <ul className="flex flex-1 flex-col gap-2">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-lg leading-relaxed">
                    <Check className="mt-0.5 size-6 shrink-0 text-primary" aria-hidden />
                    {feature}
                  </li>
                ))}
              </ul>
              <button
                disabled={!plan.price}
                className="cab-btn cab-main"
                onClick={() => choose(plan.id)}
              >
                {!plan.price
                  ? current
                    ? 'Joriy tarif'
                    : 'Bepul'
                  : current
                    ? 'Uzaytirish'
                    : planChoice === plan.id
                      ? 'Tanlandi'
                      : 'Tanlash'}
              </button>
            </li>
          )
        })}
      </ul>
      <ReceiptCleanupCard plan={planChoice} />
    </div>
  )
}
