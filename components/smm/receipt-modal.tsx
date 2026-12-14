'use client'

import { useEffect, useState } from 'react'
import { Copy, ImageUp } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatSum, type Plan } from '@/lib/smm-data'
import { useSmm } from '@/lib/smm-store'
import { Modal } from './modal'

const MAX_SIZE = 5 * 1024 * 1024

export function ReceiptModal({ plan, onClose }: { plan: Plan; onClose: () => void }) {
  const { submitReceipt, notify } = useSmm()
  const [method, setMethod] = useState<'Click' | 'Payme'>('Click')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const onFile = (next: File | undefined) => {
    setError(null)
    if (!next) return
    if (!next.type.startsWith('image/')) return setError('Faqat rasm (JPG, PNG) yuklang.')
    if (next.size > MAX_SIZE) return setError('Rasm hajmi 5 MB dan oshmasin.')
    setFile(next)
  }

  const submit = () => {
    if (!file) return setError('Iltimos, to‘lov chekini yuklang.')
    submitReceipt({ planId: plan.id, method, amount: plan.price })
    notify('Chek yuborildi. Admin tasdiqlashini kuting.')
    onClose()
  }

  return (
    <Modal title={`${plan.name} — to‘lov`} onClose={onClose}>
      <div className="flex flex-col gap-5">
        <div className="flex items-center justify-between rounded-xl bg-muted px-4 py-3">
          <span className="text-sm text-muted-foreground">To‘lov summasi</span>
          <span className="font-heading text-lg font-bold">{formatSum(plan.price)}</span>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold">To‘lov usuli</legend>
          <div className="grid grid-cols-2 gap-2">
            {(['Click', 'Payme'] as const).map((option) => (
              <label
                key={option}
                className={cn(
                  'flex cursor-pointer items-center justify-center rounded-xl border-2 py-3 text-sm font-bold transition-colors',
                  method === option ? 'border-primary bg-accent text-accent-foreground' : 'border-border',
                )}
              >
                <input type="radio" name="method" value={option} checked={method === option} onChange={() => setMethod(option)} className="sr-only" />
                {option}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex items-center justify-between gap-3 rounded-xl border p-3">
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground">Karta raqami ({method})</span>
            <span className="font-mono text-sm font-semibold">8600 •••• •••• 1994</span>
          </div>
          <button
            type="button"
            onClick={() => notify('Karta raqami nusxalandi')}
            className="flex items-center gap-1 rounded-lg bg-muted px-3 py-1.5 text-xs font-semibold"
          >
            <Copy className="size-3.5" aria-hidden />
            Nusxa
          </button>
        </div>

        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed p-5 text-center hover:border-primary">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview || '/placeholder.svg'} alt="Yuklangan to‘lov cheki" className="max-h-48 rounded-lg object-contain" />
          ) : (
            <ImageUp className="size-8 text-muted-foreground" aria-hidden />
          )}
          <span className="text-sm font-semibold">{file ? file.name : 'To‘lov chekini yuklash'}</span>
          <span className="text-xs text-muted-foreground">JPG yoki PNG, 5 MB gacha</span>
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
        </label>

        {error && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        )}

        <button type="button" onClick={submit} className="rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground">
          Chekni yuborish
        </button>
      </div>
    </Modal>
  )
}
