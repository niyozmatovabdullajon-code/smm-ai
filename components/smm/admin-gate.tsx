'use client'

import { useState, useTransition } from 'react'
import { Check, ImageOff, Minus, Plus, Trash2, X } from 'lucide-react'
import { statusLabel } from '@/lib/service-status'
import { cn } from '@/lib/utils'
import { verifyAdminPin } from '@/app/actions'
import { PLANS, formatSum } from '@/lib/smm-data'
import { useSmm } from '@/lib/smm-store'
import { Modal } from './modal'

const STATUS_LABEL = { pending: 'Kutilmoqda', approved: 'Tasdiqlandi', rejected: 'Rad etildi' } as const

export function AdminGate({ onClose }: { onClose: () => void }) {
  const [unlocked, setUnlocked] = useState(false)
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    startTransition(async () => {
      const result = await verifyAdminPin(pin)
      if (result.ok) setUnlocked(true)
      else setError(result.error ?? 'Xatolik')
    })
  }

  return (
    <Modal title={unlocked ? 'Admin panel' : 'Admin rejimi'} onClose={onClose}>
      {unlocked ? (
        <AdminPanel />
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-4">
          <label htmlFor="admin-pin" className="text-sm font-semibold">
            Maxfiy PIN kod
          </label>
          <input
            id="admin-pin"
            type="password"
            inputMode="numeric"
            autoComplete="off"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 12))}
            className="rounded-xl border bg-background px-4 py-3 text-center font-mono text-lg tracking-[0.5em] outline-none focus:border-primary"
            aria-invalid={!!error}
          />
          {error && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {error}
            </p>
          )}
          <button type="submit" disabled={pending || pin.length < 4} className="rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50">
            {pending ? 'Tekshirilmoqda…' : 'Kirish'}
          </button>
        </form>
      )}
    </Modal>
  )
}

function AdminPanel() {
  const { receipts, reviewReceipt, cleanupOldReceipts, oldReceiptImages, notify, adminUsers, adjustUserLimit } = useSmm()
  const [filter, setFilter] = useState<'pending' | 'all'>('pending')
  const pendingCount = receipts.filter((r) => r.status === 'pending').length
  const shown = filter === 'pending' ? receipts.filter((r) => r.status === 'pending') : receipts

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground">{statusLabel('admin')} · Cheklar va foydalanuvchilar namunaviy. O‘zgarishlar shu seansda qoladi.</p>
      <dl className="grid grid-cols-3 gap-2 text-center">
        {[
          ['Foydalanuvchi', adminUsers.length],
          ['Kutilmoqda', pendingCount],
          ['Eski rasm', oldReceiptImages('all')],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-col rounded-xl bg-muted py-2">
            <dt className="order-2 text-xs text-muted-foreground">{label}</dt>
            <dd className="order-1 font-heading text-lg font-bold">{value}</dd>
          </div>
        ))}
      </dl>

      <button
        type="button"
        onClick={() => notify(`${cleanupOldReceipts('all')} ta eski chek rasmi tozalandi · tarix saqlandi`)}
        className="flex items-center justify-center gap-2 rounded-xl bg-destructive/10 py-3 text-sm font-semibold text-destructive hover:bg-destructive/15"
      >
        <Trash2 className="size-4" aria-hidden />
        7 kunlik eski cheklarni tozalash
      </button>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold">Click / Payme cheklari</h3>
          <div role="radiogroup" aria-label="Cheklar filtri" className="flex gap-1 rounded-lg bg-muted p-0.5 text-xs font-semibold">
            {(['pending', 'all'] as const).map((f) => (
              <button
                key={f}
                type="button"
                role="radio"
                aria-checked={filter === f}
                onClick={() => setFilter(f)}
                className={cn('rounded-md px-2.5 py-1', filter === f ? 'bg-card text-primary shadow-sm' : 'text-muted-foreground')}
              >
                {f === 'pending' ? 'Kutilmoqda' : 'Barchasi'}
              </button>
            ))}
          </div>
        </div>
        {shown.length === 0 && <p className="text-sm text-muted-foreground">Cheklar yo‘q</p>}
        <ul className="flex flex-col gap-2">
          {shown.map((receipt) => (
            <li key={receipt.id} className="flex items-center gap-3 rounded-xl border p-3">
              {receipt.imageUrl ? (
                <a href={receipt.imageUrl} target="_blank" rel="noreferrer" className="size-10 shrink-0 overflow-hidden rounded-lg border bg-muted" aria-label="Chek rasmini ochish">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={receipt.imageUrl || '/placeholder.svg'} alt="" className="size-full object-cover" />
                </a>
              ) : (
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground" title="Rasm o‘chirilgan, matn saqlangan">
                  <ImageOff className="size-4" aria-hidden />
                  <span className="sr-only">Rasm o‘chirilgan</span>
                </span>
              )}
              <div className="flex flex-1 flex-col gap-0.5">
                <span className="text-sm font-semibold">
                  {receipt.user} · {PLANS.find((p) => p.id === receipt.planId)?.name}
                </span>
                <span className="text-xs text-muted-foreground">
                  {receipt.method} · {formatSum(receipt.amount)} · {new Date(receipt.createdAt).toLocaleDateString('uz-UZ')}
                </span>
              </div>
              {receipt.status === 'pending' ? (
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => reviewReceipt(receipt.id, 'approved')}
                    aria-label={`${receipt.user} chekini tasdiqlash`}
                    className="flex size-8 items-center justify-center rounded-lg bg-success text-primary-foreground"
                  >
                    <Check className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => reviewReceipt(receipt.id, 'rejected')}
                    aria-label={`${receipt.user} chekini rad etish`}
                    className="flex size-8 items-center justify-center rounded-lg bg-destructive text-primary-foreground"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ) : (
                <span
                  className={cn(
                    'rounded-md px-2 py-0.5 text-xs font-semibold',
                    receipt.status === 'approved' ? 'bg-success/15 text-success' : 'bg-destructive/10 text-destructive',
                  )}
                >
                  {STATUS_LABEL[receipt.status]}
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-sm font-bold">Foydalanuvchilar va AI limitlari</h3>
        <ul className="divide-y rounded-xl border">
          {adminUsers.map((u) => (
            <li key={u.user} className="flex items-center gap-3 px-3 py-2.5 text-sm">
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">{u.user}</span>
                <span className="text-xs text-muted-foreground">{u.plan}</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => adjustUserLimit(u.user, -5)}
                  aria-label={`${u.user} limitini 5 ga kamaytirish`}
                  className="flex size-8 items-center justify-center rounded-lg border hover:bg-muted"
                >
                  <Minus className="size-3.5" />
                </button>
                <span className="w-12 text-center font-mono font-semibold" aria-live="polite">
                  {u.limits}
                </span>
                <button
                  type="button"
                  onClick={() => adjustUserLimit(u.user, 5)}
                  aria-label={`${u.user} limitini 5 ga oshirish`}
                  className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground"
                >
                  <Plus className="size-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
