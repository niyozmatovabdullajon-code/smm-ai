'use client'

import { useState, useEffect, useTransition } from 'react'
import { logout, manage, overview, proofImage, verifyAdminPin } from '@/app/actions'
import { formatSum } from '@/lib/smm-data'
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
      const result = await verifyAdminPin(pin).catch(() => ({ ok: false, error: 'Baza ulanmagan' }))
      if (result.ok) {
        setPin('')
        setUnlocked(true)
      } else setError(result.error ?? 'Xatolik')
    })
  }

  return (
    <Modal
      title={unlocked ? 'Admin panel' : 'Admin rejimi'}
      onClose={() => {
        if (unlocked) void logout().catch(() => {})
        onClose()
      }}
    >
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
          <button
            type="submit"
            disabled={pending || pin.length < 8}
            className="rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50"
          >
            {pending ? 'Tekshirilmoqda…' : 'Kirish'}
          </button>
        </form>
      )}
    </Modal>
  )
}

function AdminPanel() {
  const [data, set] = useState<Awaited<ReturnType<typeof overview>>>(),
    [busy, lock] = useState(false),
    [photo, show] = useState<{ id: string; url: string }>()
  const { notify } = useSmm()
  useEffect(() => {
    overview()
      .then(set)
      .catch(() => notify('Admin sessiyasini tekshiring'))
  }, [notify])
  async function act(action: Parameters<typeof manage>[0] | 'view', id: string) {
    lock(true)
    try {
      if (action === 'view') {
        const url = await proofImage(id)
        if (url) show({ id, url })
        else notify('Rasm tozalangan')
      } else {
        await manage(action, id)
        show(undefined)
        set(await overview())
        notify('Saqlandi')
      }
    } catch {
      notify('Amal bajarilmadi. Sessiya va holatni tekshiring.')
    } finally {
      lock(false)
    }
  }
  if (!data) return <p>Yuklanmoqda…</p>
  return (
    <fieldset
      disabled={busy}
      className="min-w-0 space-y-3 text-sm [&_button]:rounded-lg [&_button]:border [&_button]:p-2"
    >
      <h2 className="font-bold">Cheklar · avval kutilayotganlar</h2>
      <button
        onClick={() => {
          if (confirm('7 kundan oldin ko‘rilgan chek rasmlari o‘chirilsinmi?')) void act('clean', '')
        }}
      >
        Eski rasmlarni tozalash
      </button>
      {data.requests.map((r) => (
        <article className="space-y-2 rounded-xl border p-3" key={r.id}>
          <p>
            {r.owner.slice(0, 12)} · {r.plan} · {formatSum(r.amount)} ·{' '}
            {STATUS_LABEL[r.state as keyof typeof STATUS_LABEL]}
          </p>
          <p>{new Date(r.created).toLocaleString()}</p>
          <button onClick={() => act('view', r.id)}>Chekni ochish</button>
          {photo?.id === r.id && (
            <>
              <img src={photo.url} alt="Chek" className="w-full" />
              {r.state === 'pending' && (
                <div className="flex justify-between">
                  <button onClick={() => act('rejected', r.id)}>Rad etish</button>
                  <button
                    onClick={() => {
                      if (confirm('Bankdagi tushumni tekshirdingizmi? Obuna faollashadi.'))
                        void act('approved', r.id)
                    }}
                  >
                    Tasdiqlash
                  </button>
                </div>
              )}
            </>
          )}
        </article>
      ))}
      <h2 className="font-bold">Limitlar · 100 tagacha hisob</h2>
      {data.users.map((u) => (
        <div className="flex flex-wrap items-center justify-between" key={u.owner}>
          <span>
            {u.owner.slice(0, 12)} · {u.plan}
          </span>
          <button onClick={() => act('minus', u.owner)}>−</button>
          {u.balance}
          <button onClick={() => act('plus', u.owner)}>＋</button>
        </div>
      ))}
    </fieldset>
  )
}
