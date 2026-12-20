import type { Channel, Controls } from './tg-admin'
import { Panel, inputClass } from '../ui'

export function ChannelList({
  channels,
  selected,
  select,
  busy,
  submit,
}: Controls & {
  channels: Channel[]
  selected?: string
  select: (id: string) => void
}) {
  return (
    <Panel title="Telegram kanalini ulash" className="cabinet cab-card [&_h2]:text-2xl">
      {channels.length > 0 && (
        <label className="text-lg">
          Faol kanal
          <select
            disabled={busy}
            value={selected}
            onChange={(e) => select(e.target.value)}
            className={inputClass + ' min-h-[64px] !text-lg !rounded-2xl'}
          >
            {channels.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} · {c.chat}
              </option>
            ))}
          </select>
        </label>
      )}
      <details open={!channels.length}>
        <summary className="cursor-pointer font-semibold text-primary">Kanal ulash yoki tokenni yangilash</summary>
        <p className="my-3 text-lg text-muted-foreground">
          Botni kanalga administrator qilib qo‘shing. Post joylash, yopiq kanal uchun esa a’zo taklif qilish
          huquqini ham bering. Ulanish joriy brend hisobiga saqlanadi.
        </p>
        <form
          className="grid gap-3 sm:grid-cols-2"
          onSubmit={async (e) => {
            e.preventDefault()
            const el = e.currentTarget
            const form = new FormData(el)
            form.set('action', 'connect')
            el.reset()
            await submit(form)
          }}
        >
          <input
            required
            name="token"
            autoComplete="off"
            type="password"
            className={inputClass + ' min-h-[64px] !text-lg !rounded-2xl'}
            aria-label="Bot tokeni"
            placeholder="BotFather tokeni"
          />
          <input
            required
            name="chat"
            className={inputClass + ' min-h-[64px] !text-lg !rounded-2xl'}
            aria-label="Kanal"
            placeholder="@kanal yoki -100…"
          />
          <button disabled={busy} className="cab-btn cab-main sm:col-span-2">
            Tekshirish va ulash
          </button>
        </form>
      </details>
    </Panel>
  )
}
