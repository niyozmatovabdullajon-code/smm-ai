'use client'
import { useState } from 'react'
import { ShieldCheck, KeyRound, LogOut, Smartphone, RotateCcw } from 'lucide-react'
import { accountAction, leaveDevice } from '@/app/cabinet-actions'
import { useSmm } from '@/lib/smm-store'

export function Recovery() {
  const { account, bindPhone } = useSmm()
  const [mode, pick] = useState<'save' | 'restore'>(account?.suffix ? 'restore' : 'save')
  const [busy, lock] = useState(false),
    [note, show] = useState('')
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const el = event.currentTarget
    const values = new FormData(el)
    const pin = String(values.get('pin')),
      phone = String(values.get('phone'))
    if (mode === 'save' && pin !== values.get('repeat')) return show('PIN kodlar mos kelmadi.')
    lock(true)
    show('')
    try {
      const error = await accountAction(mode, phone, pin)
      if (error) return show(error)
      if (mode === 'restore') {
        window.location.reload()
        return
      }
      bindPhone(phone.replace(/\D/g, '').slice(-4))
      el.reset()
      show('Hisob saqlandi. Boshqa qurilmada shu raqam va PIN bilan tiklashingiz mumkin.')
    } catch {
      show('Amal tugamadi. Bazaga ulanishni tekshiring.')
    } finally {
      lock(false)
    }
  }
  return (
    <section className="cab-card space-y-5">
      <h2 className="flex items-center gap-3">
        <ShieldCheck className="shrink-0 text-primary" />
        Hisobga kirish
      </h2>
      {account?.suffix && (
        <p className="rounded-2xl bg-accent p-4 font-bold text-accent-foreground">
          Hisob saqlangan · +998 •• ••• {account.suffix}
        </p>
      )}
      <p>Telefon raqami hisob nomi sifatida ishlaydi. SMS yuborilmaydi. PINni hech kimga bermang.</p>
      {!account?.ready && (
        <p role="status" className="rounded-2xl border p-4">
          {account
            ? 'Serverda tiklash kaliti sozlanmagan.'
            : 'Tiklash uchun PostgreSQL bazasi va kabinet jadvallari kerak.'}{' '}
          Joriy hisob cookie orqali ochiladi.
        </p>
      )}
      {account?.restored ? (
        <button
          className="cab-btn w-full"
          disabled={busy}
          onClick={async () => {
            lock(true)
            try {
              await leaveDevice()
              window.location.reload()
            } catch {
              show('Hisobdan chiqib bo‘lmadi.')
              lock(false)
            }
          }}
        >
          <LogOut />
          Avvalgi hisobga qaytish
        </button>
      ) : (
        <>
          {!account?.suffix && (
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                aria-pressed={mode === 'save'}
                className="cab-btn"
                disabled={busy}
                onClick={() => {
                  pick('save')
                  show('')
                }}
              >
                <Smartphone />
                Hisobni saqlash
              </button>
              <button
                aria-pressed={mode === 'restore'}
                className="cab-btn"
                disabled={busy}
                onClick={() => {
                  pick('restore')
                  show('')
                }}
              >
                <RotateCcw />
                Tiklash
              </button>
            </div>
          )}
          {(!account?.suffix || mode === 'restore') && (
            <form key={mode} className="grid max-w-2xl gap-4" onSubmit={submit}>
              {mode === 'restore' && (
                <p>
                  Saqlangan hisobingiz ochiladi. Bu brauzerdagi avvalgi hisob alohida qoladi. Saqlanmagan tahrirlar
                  yo‘qoladi.
                </p>
              )}
              <label>
                Telefon raqami
                <input
                  name="phone"
                  type="tel"
                  autoComplete="username"
                  placeholder="+998 90 123 45 67"
                  required
                  maxLength={24}
                />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label>
                  4 xonali PIN
                  <input
                    type="password"
                    name="pin"
                    required
                    inputMode="numeric"
                    pattern="[0-9]{4}"
                    maxLength={4}
                    placeholder="••••"
                    autoComplete={mode === 'save' ? 'new-password' : 'current-password'}
                  />
                </label>
                {mode === 'save' && (
                  <label>
                    PINni takrorlang
                    <input
                      type="password"
                      name="repeat"
                      required
                      inputMode="numeric"
                      pattern="[0-9]{4}"
                      maxLength={4}
                      placeholder="••••"
                      autoComplete="new-password"
                    />
                  </label>
                )}
              </div>
              <button className="cab-btn cab-main" disabled={busy || !account?.ready}>
                <KeyRound />
                {busy ? 'Tekshirilmoqda…' : mode === 'save' ? 'Raqamga bog‘lash' : 'Hisobni tiklash'}
              </button>
            </form>
          )}
        </>
      )}
      {note && (
        <p role="status" className="font-semibold">
          {note}
        </p>
      )}
    </section>
  )
}
