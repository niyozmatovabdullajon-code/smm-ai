'use client'

import { useState } from 'react'
import { Gift, Moon } from 'lucide-react'
import { PLANS } from '@/lib/smm-data'
import { useSmm } from '@/lib/smm-store'
import { BrandProfile } from './profile/brand-profile'
import { ReceiptCleanupCard } from './profile/receipt-cleanup-card'

export function ProfileView() {
  const { planId, limits, dark, toggleDark, addBonus, notify } = useSmm()
  const [invited, setInvited] = useState(false)
  const plan = PLANS.find((p) => p.id === planId)

  const invite = async () => {
    const link = `${window.location.origin}/?ref=jasur`
    try {
      await navigator.clipboard.writeText(link)
    } catch {}
    if (!invited) {
      addBonus(3)
      setInvited(true)
      notify('Havola nusxalandi · +3 bonus limit qo‘shildi')
    } else notify('Havola nusxalandi')
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-5">
      <div className="flex items-center gap-4 rounded-2xl border bg-card p-5">
        <span className="flex size-14 items-center justify-center rounded-full bg-primary font-heading text-lg font-bold text-primary-foreground">JA</span>
        <div className="flex flex-col">
          <h1 className="text-lg font-bold">Jasur Aliyev</h1>
          <p className="text-sm text-muted-foreground">
            {plan?.name} tarif · {limits} limit
          </p>
        </div>
      </div>

      <ReceiptCleanupCard />

      <BrandProfile />

      <div className="flex flex-col gap-3 rounded-2xl bg-cta/10 p-5">
        <div className="flex items-center gap-2 font-semibold">
          <Gift className="size-5 text-cta" aria-hidden />
          Do‘stingizni taklif qiling
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">Har bir taklif qilingan do‘st uchun +3 bonus AI limit oling.</p>
        <button type="button" onClick={invite} className="rounded-xl bg-cta py-3 text-sm font-semibold text-cta-foreground">
          Taklif havolasini nusxalash
        </button>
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
