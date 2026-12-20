'use client'
import {BusinessPanel} from './business-panel'
import {BriefcaseBusiness} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  BookOpen,
  CalendarDays,
  ChartNoAxesCombined,
  ListChecks,
  Users,
  Play,
  Pause,
  Sparkles,
  Send,
  Save,
} from 'lucide-react'
import { alertLink, generateGrowth, growthAction, growthStatus } from '@/app/growth-actions'
import { batchSchema, categories, fields, ranking, type Facts, type Quiz } from '@/lib/growth'
import { useSmm } from '@/lib/smm-store'

type Data = Awaited<ReturnType<typeof growthStatus>>
type Command = Parameters<typeof growthAction>[1]
const tabs = [
  ['Bilimlar bazasi', BookOpen],
  ['ABCD testlar', ListChecks],
  ['Kontent reja', CalendarDays],
  ['O‘sish tahlili', ChartNoAxesCombined],
  ['Reklama CRM', Users],
  ['Biznes vositalari', BriefcaseBusiness],
] as const
const main = 'cab-btn cab-main w-full'
const blank = (): Quiz => ({ text: '', options: ['', '', '', ''], correct: 0, explanation: '' })
const time = (d: Date) =>
  new Date(d).toLocaleString('uz-UZ', {
    timeZone: 'Asia/Tashkent',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
const metricNames = { views: 'Ko‘rishlar', forwards: 'Ulashishlar', joined: 'Yangi obunachilar' }
export function GrowthPanel({ channel, refresh }: { channel: string; refresh: () => void }) {
  const { notify, limits } = useSmm()
  const [data, set] = useState<Data>(),
    [issue, fail] = useState(''),
    [tab, select] = useState(0),
    [busy, lock] = useState(false),
    [notice, tell] = useState('')
  const [items, edit] = useState<Quiz[]>([]),
    [minutes, interval] = useState(3),
    [post, write] = useState(''),
    [category, kind] = useState<string>(categories[0]),
    [ad, advertise] = useState(false),
    [advice, advise] = useState(''),
    [link, show] = useState('')
  const [selected, choose] = useState('')
  const quizId = useRef(''),
    postId = useRef(''),
    last = useRef<string | null>(null),
    sequence = useRef(0)
  const read = useCallback(async () => {
    const version = ++sequence.current
    try {
      const result = await growthStatus(channel)
      if (sequence.current !== version) return
      const latest =
        result.leads
          .filter((l) => l.ready)
          .map((l) => new Date(l.ready!).getTime())
          .sort((a, b) => b - a)[0]
          ?.toString() || ''
      if (latest && last.current !== null && latest !== last.current)
        notify('Reklamadan kelgan mijoz to‘lovga tayyor')
      last.current = latest
      set(result)
      fail('')
    } catch {
      fail('Tahlil ochilmadi. db/telegram-growth.sql migratsiyasi va ulanishni tekshiring.')
    }
  }, [channel, notify])
  useEffect(() => {
    void read()
    const timer = setInterval(
      () => {
        if (!document.hidden && !busy) void read()
      },
      busy ? 30000 : 5000,
    )
    return () => {
      clearInterval(timer)
      sequence.current++
    }
  }, [read, busy])
  async function act(cmd: Command) {
    lock(true)
    tell('')
    try {
      const msg = await growthAction(channel, cmd)
      tell(msg)
      notify(msg)
      if (cmd.type === 'start' && msg.startsWith('Navbat yaratildi')) {
        edit([])
        quizId.current = ''
        document.getElementById('growth-top')?.scrollIntoView()
      }
      if (cmd.type === 'post' && ['Post rejalashtirildi.', 'Post yuborildi.'].includes(msg)) {
        write('')
        postId.current = ''
      }
      refresh()
    } catch {
      tell('Natija noma’lum. Qayta yuborishdan oldin navbatni tekshiring.')
    } finally {
      lock(false)
    }
  }
  async function generate(task: string, form = new FormData()) {
    form.set('task', task)
    form.set('category', category)
    const pdf = form.get('pdf')
    if (pdf instanceof File && pdf.size > 8 * 1024 * 1024) return tell('PDF 8 MB dan oshmasin.')
    lock(true)
    tell('Gemini tayyorlamoqda…')
    try {
      const r = await generateGrowth(channel, form)
      if (r.error) return tell(r.error)
      if (r.items) {
        edit(r.items)
        quizId.current = ''
      }
      if (r.text && task === 'post') {
        write(r.text)
        postId.current = ''
      }
      if (r.text && task === 'analysis') advise(r.text)
      tell(r.items ? r.items.length + ' ta savol olindi. Asl manba bilan solishtiring.' : 'Natija tayyor.')
      refresh()
    } catch {
      tell('Gemini javobi kelmadi. Fayl hajmi va ulanishni tekshiring.')
    } finally {
      lock(false)
    }
  }
  if (!data)
    return (
      <div className="cab-card text-lg" role="status">
        {issue || 'Kanal ma’lumotlari yuklanmoqda…'}
      </div>
    )
  const { series: s, stats, audience, leads } = data
  const stat = stats.find((r) => r.id === selected) || stats[0]
  const running = s && !s.finished
  const delta = audience.length > 1 ? audience[0].members - audience.at(-1)!.members : null
  const ready = leads.filter((l) => l.ready)
  const update = (i: number, patch: Partial<Quiz>) => {
    quizId.current = ''
    edit(items.map((q, n) => (i === n ? { ...q, ...patch } : q)))
  }
  return (
    <section id="growth-top" className="cabinet space-y-4">
      <div className="cab-hero rounded-3xl p-6 text-white">
        <h2>AI kanal boshqaruvi</h2>
        <p className="mt-2">
          Toshkent vaqti · {limits} limit · {data.bot ? '@' + data.bot : 'Sotuvchi ulanmagan'}
        </p>
        {!data.configured && <p className="mt-3">Jadval uchun serverda CRON_SECRET va rejalashtiruvchi kerak.</p>}
        {running && (
          <div className="mt-4 space-y-3">
            <p className="font-bold">
              Yuborildi {s.sent}/{s.total} · Kutilmoqda {s.total - s.sent}
            </p>
            <progress className="w-full accent-teal-300" max={s.total} value={s.sent} />
            <p>
              {s.state === 'sending'
                ? 'Yuborilmoqda'
                : s.state === 'unknown'
                  ? 'Tasdiq yo‘q. Avval kanalni tekshiring.'
                  : s.state === 'empty'
                    ? 'Limit tugadi'
                    : s.state === 'failed'
                      ? 'Telegram rad etdi'
                      : s.paused
                        ? 'Pauzada'
                        : s.due
                          ? 'Keyingi savol · ' + time(s.due)
                          : ''}{' '}
              · Har {s.minutes} daqiqada
            </p>
            <div className="flex flex-wrap gap-3 text-foreground">
              <button
                className="cab-btn"
                disabled={busy || s.state === 'unknown'}
                onClick={() => act({ type: s.paused ? 'resume' : 'pause', series: s.id })}
              >
                {s.paused ? (
                  <>
                    <Play />
                    Davom ettirish
                  </>
                ) : (
                  <>
                    <Pause />
                    Pauza
                  </>
                )}
              </button>
              <button
                className="cab-btn"
                disabled={busy || s.state === 'sending'}
                onClick={() => {
                  if (confirm('Qolgan savollar yuborilmaydi. Navbat yakunlansinmi?'))
                    void act({ type: 'stop', series: s.id })
                }}
              >
                Yakunlash
              </button>
            </div>
          </div>
        )}
        {s?.finished && (
          <p>
            Oxirgi navbat yakunlandi · {s.sent}/{s.total} yuborildi
          </p>
        )}
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {tabs.map(([label, Icon], i) => (
          <button
            key={label}
            className="cab-btn"
            aria-pressed={tab === i}
            onClick={() => {
              select(i)
              tell('')
            }}
          >
            <Icon className="text-primary" />
            {label}
            {i === 4 && ready.length > 0 ? ' · ' + ready.length : ''}
          </button>
        ))}
      </div>
      {!!(issue || notice) && (
        <p className="rounded-2xl bg-accent p-4 text-accent-foreground" role="status">
          {issue || notice}
        </p>
      )}
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        {tab===5&&<BusinessPanel key={channel} channel={channel}/>}
        <div hidden={tab !== 0}>
          <form
            className="cab-card space-y-4"
            onSubmit={(e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget)
              const facts = Object.fromEntries(
                Object.keys(fields).map((k) => [k, String(f.get(k) || '')]),
              ) as Facts
              void act({ type: 'facts', facts, ai: f.has('ai'), comments: f.has('comments') })
            }}
          >
            <h2>Bilimlar bazasi</h2>
            <p>
              Shu brendning barcha kanallari uchun. Faqat mijozga ko‘rsatish mumkin bo‘lgan ma’lumotni kiriting.
            </p>
            {(Object.keys(fields) as (keyof Facts)[]).map((k, i) => (
              <label className="block" key={k}>
                {fields[k]}
                <textarea
                  name={k}
                  rows={k === 'faq' ? 4 : 2}
                  maxLength={[3000, 2500, 2000, 5000, 1500][i]}
                  defaultValue={data.facts?.[k]}
                />
              </label>
            ))}
            <label className="cab-btn !justify-start">
              <input type="checkbox" name="ai" defaultChecked={data.ai} className="size-6 shrink-0" />
              Gemini bilan javob berish · 1 limit / javob
            </label>
            <label className="cab-btn !justify-start">
              <input className="size-6 shrink-0" type="checkbox" name="comments" defaultChecked={data.comments} />
              Reklama izohlariga javob berish
            </label>
            <p>Izohlar uchun sotuvchi botni kanalga bog‘langan muhokama guruhiga administrator qilib qo‘shing.</p>
            <button className={main}>
              <Save />
              Bilimlarni saqlash
            </button>
          </form>
        </div>
        <div hidden={tab !== 1} className="space-y-4">
          <form
            className="cab-card space-y-4"
            onSubmit={(e) => {
              e.preventDefault()
              if (!items.length || confirm('Tahrirdagi ro‘yxat yangilansinmi?'))
                void generate('quiz', new FormData(e.currentTarget))
            }}
          >
            <h2>30 tagacha ABCD test</h2>
            <p>8 MB gacha PDF yoki tayyor matn Gemini’ga yuboriladi. Uzun materialni 30 tadan bo‘lib yuklang.</p>
            <input
              className="block min-h-16 w-full file:mr-2 file:min-h-16 file:rounded-2xl file:bg-accent file:px-3"
              name="pdf"
              type="file"
              accept="application/pdf"
            />
            <textarea
              rows={5}
              name="source"
              aria-label="Test matni"
              placeholder="Savollar va javob kalitini joylashtiring"
              maxLength={90000}
            />
            <button className={main}>
              <Sparkles />
              Savollarni ajratish · 1 limit
            </button>
          </form>
          {items.map((q, i) => (
            <article className="cab-card space-y-3" key={i}>
              <h3 className="text-xl font-bold">{i + 1}-savol</h3>
              <textarea
                aria-label={'Savol ' + (i + 1)}
                rows={3}
                value={q.text}
                onChange={(e) => update(i, { text: e.target.value })}
              />
              <div className="grid gap-3 lg:grid-cols-2">
                {q.options.map((v, j) => (
                  <div key={j} className="flex min-w-0 items-center gap-2">
                    <button
                      type="button"
                      aria-label={'To‘g‘ri javob ' + 'ABCD'[j]}
                      aria-pressed={q.correct === j}
                      className="cab-btn min-w-16"
                      onClick={() => update(i, { correct: j })}
                    >
                      {'ABCD'[j]}
                    </button>
                    <textarea
                      rows={1}
                      aria-label={'Variant ' + 'ABCD'[j]}
                      value={v}
                      onChange={(e) =>
                        update(i, { options: q.options.map((a, n) => (n === j ? e.target.value : a)) })
                      }
                    />
                  </div>
                ))}
              </div>
              <p>
                To‘g‘ri javob · <b>{'ABCD'[q.correct]}</b>. O‘zgartirish uchun harfni bosing.
              </p>
              <label>
                Izoh
                <textarea
                  maxLength={200}
                  value={q.explanation}
                  onChange={(e) => update(i, { explanation: e.target.value })}
                />
              </label>
              {(q.text.length > 300 || q.options.some((o) => o.length > 97)) && (
                <p>Uzun matn quizdan oldin yuboriladi.</p>
              )}
              <button
                className="cab-btn"
                onClick={() => {
                  edit(items.filter((_, n) => i !== n))
                  quizId.current = ''
                }}
              >
                Olib tashlash
              </button>
            </article>
          ))}
          <div className="cab-card space-y-4">
            <button
              className="cab-btn w-full"
              disabled={items.length >= 30}
              onClick={() => {
                edit([...items, blank()])
                quizId.current = ''
              }}
            >
              ＋ Savol qo‘shish · {items.length}/30
            </button>
            <div className="flex flex-wrap gap-2">
              {[3, 5, 30].map((m) => (
                <button
                  className="cab-btn flex-1"
                  key={m}
                  aria-pressed={minutes === m}
                  onClick={() => interval(m)}
                >
                  {m} daq.
                </button>
              ))}
            </div>
            <p>
              Birinchi savol darhol chiqadi. Har bir tasdiqlangan yuborish uchun 1 limit. Limit tugasa navbat
              pauzaga o‘tadi.
            </p>
            <button
              className={main}
              disabled={!items.length || !!running}
              onClick={() => {
                const result = batchSchema.safeParse(items)
                if (!result.success) {
                  const msg =
                    'Savol, 4 ta variant va izohni tekshiring · ' +
                    (Number(result.error.issues[0].path[0]) + 1) +
                    '-savol'
                  tell(msg)
                  notify(msg)
                  return
                }
                quizId.current ||= crypto.randomUUID()
                void act({ type: 'start', minutes, items: result.data, request: quizId.current })
              }}
            >
              <Play />
              Tasdiqlash va Boshlash
            </button>
          </div>
        </div>
        <div hidden={tab !== 2}>
          <form
            className="cab-card space-y-4"
            onSubmit={(e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget)
              postId.current ||= crypto.randomUUID()
              void act({ type: 'post', at: String(f.get('at')), post, category, ad, request: postId.current })
            }}
          >
            <h2>AI kontent rejasi</h2>
            <label className="block">
              Kanal yo‘nalishi
              <input name="topic" placeholder="Ona tili, milliy sertifikat, attestatsiya" maxLength={500} />
            </label>
            <div className="grid gap-3 lg:grid-cols-2">
              {categories.map((x) => (
                <button
                  type="button"
                  key={x}
                  aria-pressed={category === x}
                  className="cab-btn"
                  onClick={() => kind(x)}
                >
                  {x}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="cab-btn w-full"
              onClick={(e) => generate('post', new FormData(e.currentTarget.form!))}
            >
              <Sparkles />
              Post yaratish · 1 limit
            </button>
            <label className="block">
              Post matni
              <textarea
                required
                rows={8}
                maxLength={4096}
                value={post}
                onChange={(e) => {
                  write(e.target.value)
                  postId.current = ''
                }}
              />
            </label>
            <label className="cab-btn">
              <input
                type="checkbox"
                checked={ad}
                onChange={(e) => advertise(e.target.checked)}
                className="size-6 shrink-0"
              />
              Batafsil ma’lumot / Narxini bilish
            </label>
            <label className="block">
              Toshkent vaqti · bo‘sh qoldirsangiz hozir yuboriladi
              <input type="datetime-local" name="at" />
            </label>
            <button className={main}>
              <Send />
              Tasdiqlash va yuborish · 1 limit
            </button>
            <p>Rejalashtirilgan postni pastdagi mavjud navbatdan kuzatishingiz yoki bekor qilishingiz mumkin.</p>
          </form>
        </div>
        <div hidden={tab !== 3} className="space-y-4">
          <div className="cab-card space-y-4">
            <h2>Kanal o‘sish tahlili</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-accent p-4">
                Obunachilar<p className="text-3xl font-bold">{audience[0]?.members ?? '—'}</p>
              </div>
              <div className="rounded-2xl bg-muted p-4">
                Sof o‘zgarish
                <p className="text-3xl font-bold">{delta == null ? '—' : (delta > 0 ? '+' : '') + delta}</p>
              </div>
            </div>
            {audience.length > 0 && (
              <p>
                {time(audience.at(-1)!.sampled)} – {time(audience[0].sampled)} · {audience.length} o‘lchov
              </p>
            )}
            <button className="cab-btn" onClick={() => act({ type: 'sample' })}>
              Hozir o‘lchash
            </button>
            <h3 className="text-xl font-bold">Nima ish beryapti?</h3>
            {(Object.keys(metricNames) as (keyof typeof metricNames)[]).map((k) => {
              const best = ranking(stats, k)[0]
              return (
                <p className="rounded-2xl bg-muted p-4" key={k}>
                  {metricNames[k]} ·{' '}
                  {best ? best.label + ' · o‘rtacha ' + best.mean + ' (' + best.n + ' ta post)' : 'Ma’lumot yo‘q'}
                </p>
              )
            })}
            <button className={main} onClick={() => generate('analysis')}>
              <Sparkles />
              AI tavsiyasi · 1 limit
            </button>
            {advice && <p className="whitespace-pre-wrap">{advice}</p>}
          </div>
          <div className="cab-card space-y-4">
            <p>
              Oxirgi 100 ta post. Ko‘rish, ulashish va postdan kelgan yangi a’zolarni Telegram statistikasidan
              kiriting yoki tashqi manbani ulang. Noma’lum qiymatlarni taxmin qilmang.
            </p>
            {stat && (
              <>
                <select
                  className="min-h-16 w-full rounded-2xl border bg-card"
                  aria-label="Statistika posti"
                  value={stat.id}
                  onChange={(e) => choose(e.target.value)}
                >
                  {stats.map((x) => (
                    <option value={x.id} key={x.id}>
                      {time(x.sent_at)} · #{x.message_id} · {x.title}
                    </option>
                  ))}
                </select>
                <form
                  key={stat.id}
                  className="grid gap-4"
                  onSubmit={(e) => {
                    e.preventDefault()
                    const f = new FormData(e.currentTarget)
                    void act({
                      type: 'measure',
                      id: stat.id,
                      views: Number(f.get('views')),
                      forwards: Number(f.get('forwards')),
                      joined: f.get('joined') ? Number(f.get('joined')) : null,
                    })
                  }}
                >
                  {(Object.keys(metricNames) as (keyof typeof metricNames)[]).map((k) => (
                    <label key={k}>
                      {metricNames[k]}
                      <input
                        type="number"
                        required={k !== 'joined'}
                        min={0}
                        name={k}
                        defaultValue={stat[k] ?? ''}
                      />
                    </label>
                  ))}
                  <button className={main}>Statistikani saqlash</button>
                </form>
              </>
            )}
          </div>
        </div>
        <div hidden={tab !== 4} className="cab-card space-y-4">
          <h2>Reklamadan kelgan mijozlar</h2>
          <p>
            {leads.length} ta murojaat · {ready.length} ta to‘lovga tayyor
          </p>
          <button
            className="cab-btn"
            disabled={!data.bot}
            onClick={async () => {
              try {
                show(await alertLink(channel))
              } catch {
                tell('Bot ulanishini tekshiring.')
              }
            }}
          >
            {data.alerts ? 'Bildirishnoma chatini yangilash' : 'Telegram bildirishnomasini ulash'}
          </button>
          {link && (
            <a className="cab-btn" target="_blank" rel="noreferrer" href={link}>
              Botda Start bosing · 5 daqiqa · Havolani ulashmang
            </a>
          )}
          {!data.bot && <p>Quyidagi Telegram sotuvchisini yoqing.</p>}
          {leads.map((l, i) => (
            <article className="rounded-2xl border p-4" key={i}>
              <b>
                {l.name} · {l.person}
              </b>
              <p>{l.title}</p>
              <p>
                {l.ready
                  ? 'Reklamadan kelgan mijoz · To‘lovga tayyor · ' + (l.notified ? 'Xabar yuborildi' : 'Kabinetda')
                  : 'Qiziqmoqda'}
              </p>
            </article>
          ))}
        </div>
      </fieldset>
    </section>
  )
}
