'use client'

import { useState } from 'react'
import { Receipt, Sparkles } from 'lucide-react'
import { formatSum } from '@/lib/smm-data'
import { useSmm } from '@/lib/smm-store'

export function ReceiptCleanupCard() {
  const { oldReceiptImages, cleanupOldReceipts, receipts, notify } = useSmm()
  const [dismissed, setDismissed] = useState(false)
  const count = oldReceiptImages('mine')
  const history = receipts.filter((r) => r.user === '@siz')

  return (
    <div className="flex flex-col gap-4">
      {count > 0 && !dismissed && (
        <section aria-labelledby="cleanup" className="flex flex-col gap-3 rounded-2xl border border-primary/30 bg-accent p-4 text-accent-foreground">
          <div className="flex items-start gap-3">
            <Sparkles className="mt-0.5 size-5 shrink-0" aria-hidden />
            <div className="flex flex-col gap-1">
              <h2 id="cleanup" className="text-sm font-bold">
                Xotirani yengillashtiraylikmi?
              </h2>
              <p className="text-pretty text-sm leading-relaxed">
                {count} ta tasdiqlangan chek rasmi 7 kundan eski. Rasmlarni o‘chirsak, to‘lov tarixingiz (summa, sana, usul) matn ko‘rinishida saqlanib qoladi.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => notify(`${cleanupOldReceipts('mine')} ta chek rasmi o‘chirildi`)}
              className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground"
            >
              Ha, o‘chirish
            </button>
            <button type="button" onClick={() => setDismissed(true)} className="flex-1 rounded-xl border bg-card py-2.5 text-sm font-semibold text-foreground">
              Keyinroq
            </button>
          </div>
        </section>
      )}

      {history.length > 0 && (
        <section aria-labelledby="tarix" className="flex flex-col gap-2 rounded-2xl border bg-card p-4">
          <h2 id="tarix" className="text-sm font-bold">
            To‘lov tarixi
          </h2>
          <ul className="flex flex-col divide-y">
            {history.map((r) => (
              <li key={r.id} className="flex items-center gap-3 py-2.5 text-sm">
                <Receipt className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="flex-1">
                  {r.method} · {formatSum(r.amount)}
                </span>
                <span className="text-xs text-muted-foreground">{new Date(r.createdAt).toLocaleDateString('uz-UZ')}</span>
                <span className="w-16 text-right text-xs text-muted-foreground">{r.imageDeleted ? 'matn' : r.imageUrl ? 'rasm' : '—'}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
