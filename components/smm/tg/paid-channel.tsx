import type { Dashboard } from '@/app/telegram-actions'
import type { Channel, Controls } from './tg-admin'
import { Panel, copyText, inputClass } from '../ui'
import { useSmm } from '@/lib/smm-store'

const plans: Record<string, string> = { month: '1 oy', quarter: '3 oy', forever: 'Cheksiz' }
const button = 'rounded-xl border px-3 py-2 text-sm font-semibold text-primary disabled:opacity-50'

export function PaidChannel({
  channel,
  passes,
  busy,
  submit,
}: Controls & { channel: Channel; passes: Dashboard['passes'] }) {
  const { notify } = useSmm()
  if (!channel.seller)
    return (
      <Panel title="Yopiq kanal obunalari">
        <p className="text-sm">Yopiq kanalni taklif huquqiga ega bot bilan ulang.</p>
      </Panel>
    )
  return (
    <Panel title="Yopiq kanal obunalari">
      <form
        className="grid gap-2 text-sm"
        onSubmit={(e) => {
          e.preventDefault()
          const form = new FormData(e.currentTarget)
          form.set('action', 'prices')
          void submit(form)
        }}
      >
        {Object.entries(plans).map(([key, label]) => (
          <label key={key}>
            {label} · so‘m
            <input
              className={inputClass}
              type="number"
              min={1}
              max={10000000000}
              required
              name={key}
              defaultValue={channel.prices?.[key]}
            />
          </label>
        ))}
        <button className={button} disabled={busy}>
          Narxlarni saqlash
        </button>
      </form>
      {channel.prices && (
        <form
          className="grid gap-2 border-t pt-4 text-sm"
          onSubmit={async (e) => {
            e.preventDefault()
            const el = e.currentTarget
            const form = new FormData(el)
            form.set('action', 'invite')
            if (await submit(form)) el.reset()
          }}
        >
          <input
            required
            className={inputClass}
            inputMode="numeric"
            name="person"
            aria-label="Telegram ID"
            placeholder="Mijozning raqamli Telegram ID’si"
          />
          <select className={inputClass} name="plan" aria-label="Obuna tarifi">
            {Object.entries(plans).map(([key, label]) => (
              <option key={key} value={key}>
                {label} · {channel.prices?.[key].toLocaleString()} so‘m
              </option>
            ))}
          </select>
          <label>
            <input required type="checkbox" name="paid" /> To‘lovni qo‘lda tekshirdim
          </label>
          <p className="text-xs text-muted-foreground">
            Muddat hozirdan boshlanadi. Taklif 24 soat amal qiladi. Mijoz so‘rov yuborgach, uni shu yerda tasdiqlang.
            Muddati tugaganlarni kanaldan qo‘lda chiqaring.
          </p>
          <button disabled={busy} className={button}>
            Bir martalik taklif yaratish
          </button>
        </form>
      )}
      <h3 className="font-semibold">Obunachilar · {passes.length}</h3>
      {passes.map((p) => (
        <div key={p.person} className="grid gap-2 rounded-xl border p-3 text-sm">
          <strong>
            {p.person} · {plans[p.plan]} · {p.price} so‘m
          </strong>
          <p>
            {!p.active ? 'Muddati tugagan' : p.approved ? 'Faol' : p.link ? 'So‘rov kutilmoqda' : 'Taklif eskirgan'}
            {p.expires && ' · ' + new Date(p.expires).toLocaleString('en-GB', { timeZone: 'Asia/Tashkent' })}
          </p>
          {p.link && (
            <>
              <input className={inputClass} readOnly value={p.link} aria-label="Taklif havolasi" />
              <button
                className={button}
                onClick={async () => notify((await copyText(p.link!)) ? 'Nusxalandi' : 'Nusxalab bo‘lmadi')}
              >
                Nusxalash
              </button>
              <button
                disabled={busy}
                className={button}
                onClick={() => {
                  const form = new FormData()
                  form.set('action', 'approve')
                  form.set('person', p.person)
                  void submit(form)
                }}
              >
                Kirishni tasdiqlash
              </button>
            </>
          )}
        </div>
      ))}
    </Panel>
  )
}
