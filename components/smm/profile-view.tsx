'use client'
import {Lesson,Bonus} from './studio/lesson'
import {Clapperboard} from 'lucide-react'
import { useState } from 'react'
import { Gift, Moon, Send, Palette, ShieldCheck, Wallet, ArrowUpRight, Zap, Layers } from 'lucide-react'
import { statusLabel } from '@/lib/service-status'
import { PLANS } from '@/lib/smm-data'
import { useSmm } from '@/lib/smm-store'
import { BrandProfile } from './profile/brand-profile'
import { ReceiptCleanupCard } from './profile/receipt-cleanup-card'
import { Recovery } from './profile/recovery'

const tabs = [
  { label: 'Brend va video', icon: Palette, color: 'bg-violet-600' },
  { label: 'Hisobni saqlash / Tiklash', icon: ShieldCheck, color: 'bg-teal-700' },
  { label: 'Obuna va cheklar', icon: Wallet, color: 'bg-blue-600' },
  { label:'Tezkor video dars', icon:Clapperboard,color:'bg-rose-600' },
]
export function ProfileView() {
  const { planId, limits, dark, toggleDark, brand, setView } = useSmm()
  const [tab, select] = useState(0)
  const plan = PLANS.find((p) => p.id === planId)
  return (
    <div className="cabinet space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">Mening profilim</h1>
        <button role="switch" aria-checked={dark} className="cab-btn" onClick={toggleDark}>
          <Moon className="text-primary" />
          Kechki rejim
          <span
            className={
              'flex h-7 w-12 items-center rounded-full p-1 ' + (dark ? 'justify-end bg-primary' : 'bg-slate-400')
            }
          >
            <span className="size-5 rounded-full bg-white" />
          </span>
        </button>
      </div>
      <div className="cab-hero relative isolate overflow-hidden rounded-[28px] p-6 text-white sm:p-8">
        <svg
          viewBox="0 0 600 240"
          preserveAspectRatio="none"
          aria-hidden
          className="absolute inset-y-0 right-0 -z-10 h-full w-3/4"
        >
          {Array.from({ length: 34 }, (_, i) => (
            <path
              key={i}
              d={`M -10 ${290 + i * 3} C 250 ${240 - i * 11} 260 ${-120 + i * 13} 640 ${64 - i * 6}`}
              fill="none"
              stroke="#ded5ff"
              opacity=".22"
              strokeWidth="1.2"
            />
          ))}
        </svg>
        <div className="flex min-w-0 items-center gap-4">
          <span className="grid size-[68px] shrink-0 place-items-center overflow-hidden rounded-2xl border border-white/35 bg-white/15 text-3xl font-bold backdrop-blur-md">
            {brand.logoUrl ? (
              <img src={brand.logoUrl} alt="" className="size-full object-contain" />
            ) : (
              brand.name[0]?.toUpperCase() || 'S'
            )}
          </span>
          <div className="min-w-0">
            <p className="text-violet-100">Faol brend</p>
            <h2 className="break-words">{brand.name || 'Mening brendim'}</h2>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-4 border-t border-white/25 pt-5 font-bold">
          <span className="flex items-center gap-2">
            <Layers />
            {plan?.name} tarifi
          </span>
          <span className="flex items-center gap-2">
            <Zap className="fill-yellow-300 text-yellow-300" />
            {limits} limit
          </span>
          <button
            className="cab-btn w-full !border-white/30 !bg-white !text-indigo-950 sm:ml-auto sm:w-auto"
            onClick={() => setView('pricing')}
          >
            Tariflar
            <ArrowUpRight />
          </button>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {tabs.map(({ label, icon: Icon, color }, i) => (
          <button
            key={label}
            className="cab-btn !justify-start !text-left"
            aria-pressed={i === tab}
            onClick={() => select(i)}
          >
            <span className={'grid size-10 shrink-0 place-items-center rounded-xl text-white ' + color}>
              <Icon />
            </span>
            {label}
          </button>
        ))}
      </div>
      <button className="cab-btn w-full" onClick={()=>setView('tg')}><Send className="text-primary"/>Telegram kanalini ulash va boshqarish<ArrowUpRight/></button>
      <Bonus/>
      {tab===3&&<Lesson/>}
      <div hidden={tab !== 0}>
        <BrandProfile />
      </div>
      <div hidden={tab !== 1}>
        <Recovery />
      </div>
      <div hidden={tab !== 2} className="space-y-4">
        <ReceiptCleanupCard />
        <button className="cab-btn cab-main w-full" onClick={() => setView('pricing')}>
          <Wallet />
          Tarif tanlash va chek yuborish
        </button>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="cab-card space-y-2">
          <h2 className="flex items-center gap-3">
            <Gift className="shrink-0 text-primary" />
            Do‘stingizni taklif qiling
          </h2>
          <p>{statusLabel('referral')} · Taklif havolasi va bonuslar tez kunda ochiladi.</p>
        </div>
        <div className="cab-card space-y-2">
          <h2 className="flex items-center gap-3">
            <Moon className="text-primary" />
            Kechki rejim
          </h2>
          <p>Ilovani soat 19:00 dan keyin ochsangiz, avtomatik yoqiladi.</p>
        </div>
      </div>
    </div>
  )
}
export function Switch({
  checked,
  onChange,
  labelledBy,
}: {
  checked: boolean
  onChange: () => void
  labelledBy?: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      onClick={onChange}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? 'bg-primary' : 'bg-input'}`}
    >
      <span
        className={`absolute left-0 top-0.5 size-5 rounded-full bg-card shadow transition-transform ${checked ? 'translate-x-5.5' : 'translate-x-0.5'}`}
      />
    </button>
  )
}
