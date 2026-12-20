'use client'
import { useState, useEffect } from 'react'
import { sellerStatus, configureSeller } from '@/app/seller-actions'
import { answer, defaults, titles, type Templates } from '@/lib/seller'
import { Panel, inputClass } from './ui'
import { useSmm } from '@/lib/smm-store'

export function SellerPanel({ platform, channel = '' }: { platform: 'instagram' | 'telegram'; channel?: string }) {
  const { brandIndex } = useSmm()
  const tg = platform === 'telegram'
  const [data, set] = useState<Awaited<ReturnType<typeof sellerStatus>>>()
  const [values, edit] = useState({ ...defaults })
  const [query, type] = useState(''),
    [sample, preview] = useState(''),
    [busy, lock] = useState(false),
    [notice, tell] = useState('')
  const [changed, dirty] = useState(false)
  useEffect(() => {
    let live = true
    async function refresh() {
      try {
        const r = await sellerStatus(platform, brandIndex)
        if (live) {
          set(r)
          if (!changed && r.replies) edit(r.replies)
        }
      } catch {
        if (live) tell('Serverga ulanib bo‘lmadi.')
      }
    }
    if (!busy) void refresh()
    const timer = setInterval(() => {
      if (!busy && !document.hidden) void refresh()
    }, 30000)
    return () => {
      live = false
      clearInterval(timer)
    }
  }, [brandIndex, platform, changed, busy])
  async function save(enabled: boolean, token: string) {
    lock(true)
    tell('')
    try {
      const error = await configureSeller(
        platform,
        brandIndex,
        enabled,
        enabled ? values : defaults,
        token,
        channel,
      )
      if (error) {
        tell(error)
        return
      }
      dirty(false)
      tell(
        enabled
          ? 'Javoblar saqlandi. Yangi shaxsiy xabarlarga avtomatik javob yoqildi.'
          : 'Avtomatik javob o‘chirildi.',
      )
    } catch {
      tell('Saqlash tasdiqlanmadi. Holatni tekshiring.')
    } finally {
      lock(false)
    }
  }
  return (
    <Panel title={tg ? 'Telegram sotuvchisi' : 'Direct sotuvchisi'}>
      <p role="status" className="text-sm">
        {!data
          ? 'Tekshirilmoqda…'
          : data.issue ||
            (data.enabled
              ? 'Avtojavob yoqilgan'
              : tg
                ? 'Avtojavob o‘chiq'
                : 'Avtojavob o‘chiq · Operator tasdig‘i kerak')}
      </p>
      {data?.bot && (
        <a className="text-primary underline" target="_blank" rel="noreferrer" href={'https://t.me/' + data.bot}>
          @{data.bot} · Botga yozish
        </a>
      )}
      <form
        className="grid gap-2 rounded-xl bg-muted p-3 text-sm"
        onSubmit={(e) => {
          e.preventDefault()
          if (query.trim()) preview(answer(query, values))
        }}
      >
        <b>Sinov suhbati</b>
        <p>Faqat shu oynada ishlaydi. Mijozlarga yuborilmaydi.</p>
        <input
          className={inputClass}
          placeholder="Masalan, narxi qancha?"
          value={query}
          onChange={(e) => {
            type(e.target.value)
            preview('')
          }}
          maxLength={500}
          required
        />
        <button className="rounded-lg bg-primary p-2 text-primary-foreground">Javobni sinash</button>
        {sample && <output className="whitespace-pre-wrap break-words rounded-lg bg-card p-3">{sample}</output>}
      </form>
      <form
        className="grid gap-3 text-sm"
        onSubmit={async (e) => {
          e.preventDefault()
          const el = e.currentTarget
          const token = el.querySelector<HTMLInputElement>('[name=token]')
          const secret = token?.value || ''
          if (token) token.value = ''
          await save(true, secret)
        }}
      >
        <details>
          <summary className="cursor-pointer font-semibold">Javob matnlarini sozlash</summary>
          {(Object.keys(titles) as (keyof Templates)[]).map((k) => (
            <label className="mt-3 block" key={k}>
              {titles[k]}
              <textarea
                className={inputClass}
                value={values[k]}
                maxLength={850}
                required
                onChange={(e) => {
                  dirty(true)
                  preview('')
                  edit({ ...values, [k]: e.target.value })
                }}
              />
            </label>
          ))}
        </details>
        <p className="text-xs text-muted-foreground">
          {tg
            ? 'Botga shaxsiy yozilgan matnlar uchun. Kanal izohlariga javob bermaydi.'
            : 'Faqat yangi Direct matnlari uchun. Post va Reels izohlarini operator tasdiqlaydi.'}{' '}
          Yoqilganda yuqoridagi tayyor matnlar yuboriladi. AI limiti sarflanmaydi.
        </p>
        {tg && (
          <label>
            {data?.bot
              ? 'Tokenni yangilash (ixtiyoriy)'
              : channel
                ? 'Bo‘sh qoldirsangiz tanlangan kanal boti ishlatiladi'
                : 'BotFather tokeni'}
            <input
              className={inputClass}
              type="password"
              autoComplete="off"
              name="token"
              placeholder="Bot tokeni"
            />
            <span className="text-xs">
              Alohida bot ishlating. Webhook yoqilganda polling to‘xtaydi. O‘chirish faqat javob yuborishni
              to‘xtatadi.
            </span>
          </label>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            disabled={busy || !data || !!data.issue}
            className="rounded-lg border p-2 font-semibold disabled:opacity-50"
          >
            {data?.enabled ? 'Javoblarni yangilash' : 'Saqlash va avtojavobni yoqish'}
          </button>
          {data?.enabled && (
            <button
              disabled={busy}
              type="button"
              onClick={() => save(false, '')}
              className="rounded-lg border p-2"
            >
              O‘chirish
            </button>
          )}
        </div>
      </form>
      {notice && (
        <p role="status" className="text-sm">
          {notice}
        </p>
      )}
      {!!data?.recent.length && (
        <details>
          <summary>Oxirgi xabarlar</summary>
          {data.recent.map((r, i) => (
            <div className="break-words border-b py-3 text-sm" key={i}>
              <b>{r.name}</b>
              <p>{r.body}</p>
              <p>
                {r.state === 'sent' ? 'Yuborildi' : r.state === 'new' ? 'Yuborilmadi' : 'Telegramda tekshiring'} ·{' '}
                {r.reply}
              </p>
            </div>
          ))}
        </details>
      )}
    </Panel>
  )
}
