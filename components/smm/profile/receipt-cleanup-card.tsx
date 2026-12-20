'use client'
import { useState, useEffect } from 'react'
import { myBilling, submitProof } from '@/app/actions'
import { formatSum, PLANS } from '@/lib/smm-data'
import { useSmm } from '@/lib/smm-store'

export function ReceiptCleanupCard({ plan }: { plan?: string }) {
  const [data, set] = useState<Awaited<ReturnType<typeof myBilling>>>(),
    [busy, lock] = useState(false),
    [error, fail] = useState(false)
  const { notify } = useSmm()
  useEffect(() => {
    myBilling()
      .then(set)
      .catch(() => fail(true))
  }, [])
  if (!data) return <p>{error ? 'Obuna bazasiga ulanib bo‘lmadi' : 'Yuklanmoqda…'}</p>
  const current = PLANS.find((p) => p.id === plan && p.price)
  return (
    <section className="space-y-3 rounded-2xl border bg-card p-4 text-sm">
      <h2 className="font-bold">Obuna va to‘lovlar</h2>
      {data.expires && <p>Obuna muddati · {new Date(data.expires).toLocaleDateString('uz-UZ')}</p>}
      {current &&
        !data.rows.some((r) => r.state === 'pending') &&
        (data.instructions ? (
          <form
            key={plan}
            className="grid gap-3"
            onSubmit={async (e) => {
              e.preventDefault()
              lock(true)
              try {
                await submitProof(new FormData(e.currentTarget))
                set(await myBilling())
                notify('Chek tekshiruvga yuborildi')
              } catch {
                notify('Chekni, mavjud arizani va ulanishni tekshiring')
              } finally {
                lock(false)
              }
            }}
          >
            <b>
              {current.name} · {formatSum(current.price)}
            </b>
            <p className="whitespace-pre-line">{data.instructions}</p>
            <p>
              Tasdiqdan keyin yangi tarif darhol amal qiladi, muddat bir oyga uzayadi. Qolgan limitlar saqlanadi.
              Obuna shu brauzerga bog‘langan. Cookie fayllarini o‘chirmang.
            </p>
            <input type="hidden" name="plan" value={plan} />
            <label>
              Chek · JPG yoki PNG, 1,5 MB gacha. Maxfiy ma’lumotlarni berkiting.
              <input className="block w-full" type="file" name="proof" required accept="image/jpeg,image/png" />
            </label>
            <button className="rounded-xl bg-primary p-3 text-primary-foreground" disabled={busy}>
              Chekni yuborish
            </button>
          </form>
        ) : (
          <p>To‘lov yo‘riqnomasi hali sozlanmagan.</p>
        ))}
      {!data.rows.length && <p>Cheklar yo‘q</p>}
      {data.rows.map((r) => (
        <p key={r.id}>
          {new Date(r.created).toLocaleDateString('uz-UZ')} · {r.plan} · {formatSum(r.amount)} ·{' '}
          {r.state === 'approved' ? 'Tasdiqlandi' : r.state === 'rejected' ? 'Rad etildi' : 'Kutilmoqda'}
        </p>
      ))}
    </section>
  )
}
