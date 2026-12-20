'use client'
import { useEffect, useState, useCallback } from 'react'
import { Gift, Users, CalendarClock, Crown, Copy, RefreshCw } from 'lucide-react'
import { pauseCampaign, businessList, createCampaign, reviewVip } from '@/app/business-actions'
const types = [
  ['gift', 'Obuna va sovg‘a', Gift],
  ['ref', 'Do‘st taklifi', Users],
  ['web', 'Vebinar', CalendarClock],
  ['vip', 'VIP obuna', Crown],
] as const
export function BusinessPanel({ channel }: { channel: string }) {
  const [kind, choose] = useState<string>('gift'),
    [data, set] = useState<Awaited<ReturnType<typeof businessList>>>(),
    [busy, lock] = useState(false),
    [msg, say] = useState(''),
    [error, warn] = useState('')
  const refresh = useCallback(async () => {
    try {
      set(await businessList(channel))
      warn('')
    } catch {
      warn('Telegram sotuvchisini yoqing va serverda business.sql o‘rnatilganini tekshiring.')
    }
  }, [channel])
  useEffect(() => {
    void refresh()
  }, [refresh])
  async function run(fn: () => Promise<string>) {
    lock(true)
    say('')
    try {
      say(await fn())
      await refresh()
    } catch {
      say('Natijani yangilab tekshiring.')
    } finally {
      lock(false)
    }
  }
  return (
    <fieldset disabled={busy} className="min-w-0 space-y-4">
      <div className="cab-card space-y-4">
        <h2>Biznes vositalari</h2>
        <p>
          {data
            ? '@' + data.bot + ' · Havolani obunachilarga ulashing.'
            : 'Brendning Telegram sotuvchisi orqali ishlaydi.'}
        </p>
        <div className="grid gap-3 md:grid-cols-2">
          {types.map(([key, name, Icon]) => (
            <button
              className="cab-btn"
              key={key}
              aria-pressed={kind === key}
              onClick={() => {
                choose(key)
                say('')
              }}
            >
              <Icon className="text-primary" />
              {name}
            </button>
          ))}
        </div>
        {error && <p role="alert">{error}</p>}
      </div>
      <form
        key={kind}
        className="cab-card space-y-4 [&_label]:block"
        onSubmit={(e) => {
          e.preventDefault()
          const form = e.currentTarget,
            fields = new FormData(form)
          void run(async () => {
            const result = await createCampaign(channel, fields)
            if (result.link) {
              form.reset()
              return 'Havola tayyor. Quyidagi ro‘yxatdan nusxa oling.'
            }
            return result.error || 'Saqlanmadi.'
          })
        }}
      >
        <input type="hidden" name="kind" value={kind} />
        <label>
          {kind === 'web' ? 'Vebinar mavzusi' : 'Nomi'}
          <input name="title" required maxLength={120} />
        </label>
        {(kind === 'gift' || kind === 'ref') && (
          <>
            <label>
              Majburiy Telegram kanallari
              <textarea
                required
                name="channels"
                rows={3}
                placeholder={'@kanal_nomi\n-1001234567890 https://t.me/+taklif'}
              />
            </label>
            <p>
              Har satrga bir kanal yozing. Yopiq kanal ID yoniga taklif havolasini qo‘ying. Bot barcha
              kanallarda administrator bo‘lishi kerak.
            </p>
            <label>
              Instagram havolasi · ixtiyoriy, obuna tekshirilmaydi
              <input type="url" name="instagram" placeholder="https://instagram.com/sahifa" />
            </label>
            {kind === 'ref' && (
              <>
                <label>
                  Takliflar soni
                  <input name="goal" type="number" min={1} max={10000} defaultValue={3} required />
                </label>
                <label>
                  Bonus limit
                  <input name="bonus" type="number" min={0} max={500} defaultValue={0} />
                </label>
                <p>
                  Har yangi ishtirokchi uchun 1 ball. Maqsadga yetganda bir marta mukofot beriladi. Bonus
                  limiti sizning balansingizdan o‘tadi. Faqat material uchun 0 qoldiring.
                </p>
              </>
            )}
            <label>
              PDF · 8 MB gacha
              <input
                className="mt-2 block min-h-16 w-full rounded-2xl bg-accent p-3"
                type="file"
                accept="application/pdf"
                name="pdf"
              />
            </label>
            <label>
              Yoki test, dars, video havolasi
              <input name="link" type="url" placeholder="https://…" />
            </label>
          </>
        )}
        {kind === 'web' && (
          <>
            <p>
              Jonli dars yoki yozuv havolasini kiriting. Eslatmalar 1 kun, 1 soat, 15 daqiqa oldin va dars
              boshlanganda yuboriladi.
            </p>
            <div className="grid gap-3 md:grid-cols-2">
              {[
                ['start', 'Boshlanish'],
                ['end', 'Yakun'],
              ].map(([key, label]) => (
                <label key={key}>
                  {label} · Toshkent
                  <input type="datetime-local" name={key} required />
                </label>
              ))}
            </div>
            <label>
              Kirish havolasi
              <input name="link" type="url" required />
            </label>
            <label>
              Darsdan keyingi taklif va tariflar
              <textarea name="offer" required maxLength={2000} />
            </label>
            <label>
              To‘lov havolasi
              <input name="pay" type="url" required />
            </label>
          </>
        )}
        {kind === 'vip' && (
          <>
            {!data?.alerts && <p>Avval Reklama CRM bo‘limida egaga bildirishnomalarni ulang.</p>}
            <label>
              Yopiq kanal yoki superguruh ID
              <input name="chat" required placeholder="-100…" />
            </label>
            <label>
              Obuna muddati, kun
              <input name="days" type="number" min={4} max={3650} defaultValue={30} required />
            </label>
            <label>
              Tarif va chek bo‘yicha yo‘riqnoma
              <textarea name="tariff" required maxLength={1000} />
            </label>
            <p>
              Har bir tarifga alohida havola yarating. Botga taklif qilish va a’zolarni cheklash huquqini
              bering.
            </p>
          </>
        )}
        <button className="cab-btn cab-main w-full" disabled={!data}>
          Havola yaratish
        </button>
      </form>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2>Natijalar</h2>
        <button className="cab-btn" onClick={() => void refresh()}>
          <RefreshCw />
          Yangilash
        </button>
      </div>
      <p role="status">{busy ? 'Bajarilmoqda…' : msg}</p>
      {data?.orders.map((o) => (
        <div key={o.id} className="cab-card space-y-3 break-words">
          <h2>
            {o.title} · {o.person}
          </h2>
          <p>{o.tariff}</p>
          <p className="break-all">{o.id}</p>
          <div className="grid gap-2 lg:grid-cols-3">
            {(
              [
                ['show', 'Chekni botda ko‘rish'],
                ['approve', 'Tasdiqlash'],
                ['reject', 'Rad etish'],
              ] as const
            ).map(([action, label]) => (
              <button
                key={action}
                className="cab-btn"
                onClick={() => {
                  if (action === 'show' || confirm(o.person + ' · ' + label + '?'))
                    void run(() => reviewVip(channel, o.id, action))
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      ))}
      {data?.rows
        .filter((c) => c.kind === kind)
        .map((c) => {
          const link = 'https://t.me/' + data.bot + '?start=' + kind + '_' + c.id
          return (
            <div className="cab-card space-y-3" key={link}>
              <h2 className="break-words">{c.title}</h2>
              <p>
                {c.total} {kind === 'vip' ? 'faol a’zo' : 'ishtirokchi'}
              </p>
              <button
                className="cab-btn"
                onClick={() => void run(() => pauseCampaign(channel, c.id, !c.paused))}
              >
                {c.paused ? 'Havolani ochish' : 'Yangi qabulni to‘xtatish'}
              </button>
              {c.failed > 0 && <p>Qayta yuborish kutilmoqda · {c.failed}</p>}
              <a
                className="block break-all text-primary underline"
                href={link}
                target="_blank"
                rel="noreferrer"
              >
                {link}
              </a>
              <button
                className="cab-btn"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(link)
                    say('Havola nusxalandi.')
                  } catch {
                    say('Havolani bosib ushlab nusxalang.')
                  }
                }}
              >
                <Copy />
                Nusxa olish
              </button>
            </div>
          )
        })}
    </fieldset>
  )
}
