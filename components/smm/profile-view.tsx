'use client'

import { Gift, Moon } from 'lucide-react'
import { statusLabel } from '@/lib/service-status'
import { PLANS } from '@/lib/smm-data'
import { useSmm } from '@/lib/smm-store'
import { BrandProfile } from './profile/brand-profile'
import { ReceiptCleanupCard } from './profile/receipt-cleanup-card'

export function ProfileView() {
  const { planId, limits, dark, toggleDark } = useSmm()
  const plan = PLANS.find((p) => p.id === planId)

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-5">
      <div className="flex items-center gap-4 rounded-2xl border bg-card p-5">
        <span className="flex size-14 items-center justify-center rounded-full bg-primary font-heading text-lg font-bold text-primary-foreground">S</span>
        <div className="flex flex-col">
          <h1 className="text-lg font-bold">Namunaviy profil</h1>
          <p className="text-sm text-muted-foreground">
            {plan?.name} tarif · {limits} limit
          </p>
        </div>
      </div>

      <section className="flex flex-col gap-3">
        <p className="text-xs text-muted-foreground">Cheklar · {statusLabel('admin')}. Quyidagi to‘lovlar namuna uchun.</p>
        <ReceiptCleanupCard />
      </section>

      <BrandProfile />

      <div className="flex flex-col gap-3 rounded-2xl bg-cta/10 p-5">
        <div className="flex items-center gap-2 font-semibold">
          <Gift className="size-5 text-cta" aria-hidden />
          Do‘stingizni taklif qiling
        </div>
        <p className="text-sm text-muted-foreground">
          {statusLabel('referral')} · Taklif havolasi va bonuslar tez kunda ochiladi.
        </p>
      </div>

      <div className="flex items-center justify-between rounded-2xl border bg-card p-4">
        <div className="flex items-center gap-3">
          <Moon className="size-5 text-muted-foreground" aria-hidden />
          <div className="flex flex-col">
            <span id="dark-label" className="text-sm font-semibold">
              Kechki rejim
            </span>
            <span className="text-xs text-muted-foreground">19:00 dan keyin avtomatik yoqiladi</span>
          </div>
        </div>
        <Switch checked={dark} onChange={toggleDark} labelledBy="dark-label" />
      </div>
    </div>
  )
}

export function Switch({ checked, onChange, labelledBy }: { checked: boolean; onChange: () => void; labelledBy?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      onClick={onChange}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? 'bg-primary' : 'bg-input'}`}
    >
      <span className={`absolute left-0 top-0.5 size-5 rounded-full bg-card shadow transition-transform ${checked ? 'translate-x-5.5' : 'translate-x-0.5'}`} />
    </button>
  )
}
