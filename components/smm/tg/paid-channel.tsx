'use client'

import { useState } from 'react'
import { Crown } from 'lucide-react'
import { statusLabel } from '@/lib/service-status'
import { formatSum } from '@/lib/smm-data'
import { Field, Panel, inputClass } from '../ui'
import { Switch } from '../profile-view'

export function PaidChannel() {
  const [enabled, setEnabled] = useState(true)
  const [price, setPrice] = useState(49000)
  const [period, setPeriod] = useState<'30' | '90'>('30')
  const [autoInvite, setAutoInvite] = useState(true)
  const [autoKick, setAutoKick] = useState(true)

  const members = 214

  return (
    <Panel
      title="Yopiq kanal · Pullik obuna"
      action={
        <span className="flex items-center gap-1 rounded-full bg-cta/15 px-2 py-0.5 text-xs font-bold text-cta">
          <Crown className="size-3" aria-hidden />
          VIP
        </span>
      }
    >
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted p-3 text-center">
        <div className="flex flex-col">
          <span className="font-heading text-lg font-bold">{members}</span>
          <span className="text-xs text-muted-foreground">namunaviy obunachi</span>
        </div>
        <div className="flex flex-col">
          <span className="font-heading text-lg font-bold">{formatSum(members * price).replace(' so‘m', '')}</span>
          <span className="text-xs text-muted-foreground">so‘m / {period} kun</span>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <span id="vip-on" className="text-sm font-semibold">
          Pullik kirishni yoqish
        </span>
        <Switch checked={enabled} onChange={() => setEnabled((v) => !v)} labelledBy="vip-on" />
      </div>

      <fieldset disabled={!enabled} className="flex flex-col gap-3 disabled:opacity-50">
        <div className="grid grid-cols-2 gap-2">
          <Field label="Narx (so‘m)" htmlFor="vip-price">
            <input
              id="vip-price"
              type="number"
              min={1000}
              step={1000}
              value={price}
              onChange={(e) => setPrice(Math.max(0, Number(e.target.value) || 0))}
              className={inputClass}
            />
          </Field>
          <Field label="Muddat" htmlFor="vip-period">
            <select id="vip-period" value={period} onChange={(e) => setPeriod(e.target.value as '30' | '90')} className={inputClass}>
              <option value="30">30 kun</option>
              <option value="90">90 kun</option>
            </select>
          </Field>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-col">
            <span id="vip-invite" className="text-sm font-semibold">
              Avtomatik taklif havolasi
            </span>
            <span className="text-xs text-muted-foreground">Bir martalik havola namunasi</span>
          </div>
          <Switch checked={autoInvite} onChange={() => setAutoInvite((v) => !v)} labelledBy="vip-invite" />
        </div>
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-col">
            <span id="vip-kick" className="text-sm font-semibold">
              Muddat tugaganda chiqarish
            </span>
            <span className="text-xs text-muted-foreground">Eslatma namunasi</span>
          </div>
          <Switch checked={autoKick} onChange={() => setAutoKick((v) => !v)} labelledBy="vip-kick" />
        </div>

        <p className="text-xs text-muted-foreground">
          {statusLabel('payment')} · Narx va muddatni sinab ko‘ring. To‘lovlar olinmaydi va taklif havolasi yaratilmaydi.
        </p>
      </fieldset>
    </Panel>
  )
}
