'use client'
import { useState, useEffect, useCallback } from 'react'
import {SellerPanel} from '../seller-panel'
import { inbox, respond } from '@/app/instagram-actions'
import { useSmm } from '@/lib/smm-store'

export function InstaCrm() {
  const { brandIndex } = useSmm()
  return <Inbox key={brandIndex} />
}
function Inbox() {
  const { brandIndex, brand, notify } = useSmm()
  const [data, set] = useState<Awaited<ReturnType<typeof inbox>>>(),
    [error, fail] = useState(false)
  const [q, search] = useState(''),
    [busy, lock] = useState(false),
    [drafts, edit] = useState<Record<string, string>>({})
  const refresh = useCallback(async () => {
    try {
      set(await inbox(brandIndex))
      fail(false)
    } catch {
      fail(true)
    }
  }, [brandIndex])
  useEffect(() => {
    void refresh()
    const t = setInterval(() => {
      if (!document.hidden) void refresh()
    }, 30000)
    return () => clearInterval(t)
  }, [refresh])
  async function act(id: string, action: 'stage' | 'draft' | 'approve', text: string) {
    lock(true)
    try {
      const result = await respond(brandIndex, id, action, text)
      if (result) edit((d) => ({ ...d, [id]: result }))
      if (action === 'approve') notify('Javob yuborildi')
    } catch {
      notify('Amal tasdiqlanmadi. Holat va limitni tekshiring.')
    } finally {
      await refresh()
      lock(false)
    }
  }
  return (
    <section className="space-y-4 text-sm">
      <h1 className="text-2xl font-bold">Instagram · Mijozlar</h1>
      <SellerPanel platform="instagram" />
      <p>
        {brand.name} ·{' '}
        {error
          ? 'Baza yoki sozlamalarni tekshiring'
          : !data
            ? 'Yuklanmoqda…'
            : data.connected
              ? 'Oxirgi 100 ta xabar · 30 soniyada yangilanadi'
              : 'Instagram ulanmagan'}
      </p>
      {data && !data.connected && (
        <details>
          <summary>Administrator uchun ulash ma’lumotlari</summary>
          <p className="break-all">
            owner = {data.owner} · brand = {brandIndex}
          </p>
        </details>
      )}
      <input
        className="w-full rounded-xl border p-3"
        placeholder="Mijoz, xabar, kalit so‘z yoki holat"
        value={q}
        onChange={(e) => search(e.target.value)}
      />
      {data?.connected && !data.rows.length && <p>Hozircha xabar yo‘q.</p>}
      {data?.rows
        .filter((r) =>
          [r.name, r.body, r.keyword, r.stage, r.source].join(' ').toLowerCase().includes(q.toLowerCase()),
        )
        .map((r) => {
          const text = drafts[r.event] ?? r.reply ?? ''
          return (
            <fieldset key={r.event} disabled={busy} className="min-w-0 space-y-3 rounded-2xl border bg-card p-4">
              <div className="flex flex-wrap justify-between gap-2">
                <b>
                  {r.name} · {r.source} {r.keyword && ' · ' + r.keyword}
                </b>
                <select
                  className="bg-card"
                  value={r.stage}
                  onChange={(e) => act(r.event, 'stage', e.target.value)}
                >
                  {['Yangi', 'Muzokara', 'Sotildi'].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
              <p className="break-words">{r.body}</p>
              {r.state === 'new' ? (
                <>
                  <textarea
                    className="w-full rounded-xl border p-3"
                    value={text}
                    maxLength={950}
                    placeholder="Javobni kiriting yoki AI yordamida tayyorlang"
                    onChange={(e) => edit({ ...drafts, [r.event]: e.target.value })}
                  />
                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={() =>
                        act(
                          r.event,
                          'draft',
                          JSON.stringify({
                            name: brand.name,
                            prices: brand.priceList,
                            audience: brand.audience,
                          }).slice(0, 5000),
                        )
                      }
                    >
                      AI javob · 1 limit
                    </button>
                    <button
                      className="rounded-xl bg-primary p-3 text-primary-foreground disabled:opacity-50"
                      disabled={!text.trim()}
                      onClick={() => act(r.event, 'approve', text)}
                    >
                      {r.source === 'Direct' ? 'Direct' : 'Ommaviy izoh'} · Tasdiqlab yuborish
                    </button>
                  </div>
                </>
              ) : (
                <p className="break-words rounded-xl bg-muted p-3">
                  {r.state === 'sent' ? 'Yuborildi' : 'Instagramda tekshiring'} · {r.reply}
                </p>
              )}
            </fieldset>
          )
        })}
    </section>
  )
}
