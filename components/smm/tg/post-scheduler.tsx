'use client'

import { useState, useTransition } from 'react'
import { CalendarClock, Check, Clapperboard, Loader2, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSmm } from '@/lib/smm-store'
import { generateQuizVideo, type QuizVideo } from '@/app/ai-actions'
import { Field, Panel, Segmented, inputClass } from '../ui'
import type { Channel } from './channel-list'

type Kind = 'text' | 'voice' | 'quiz'

export type Scheduled = { id: string; kind: Kind; channel: string; at: string; title: string }

const KINDS = [
  { id: 'text', label: 'Matnli post' },
  { id: 'voice', label: 'Ovozli post' },
  { id: 'quiz', label: 'Test (ABCD)' },
] as const

const LETTERS = ['A', 'B', 'C', 'D']
const KIND_LABEL: Record<Kind, string> = { text: 'Post', voice: 'Ovoz', quiz: 'Test' }

const defaultTime = () => {
  const d = new Date(Date.now() + 60 * 60 * 1000)
  d.setMinutes(0, 0, 0)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`
}

export function PostScheduler({ channels }: { channels: Channel[] }) {
  const { consumeLimit, addBonus, notify, setView } = useSmm()
  const [kind, setKind] = useState<Kind>('quiz')
  const [channel, setChannel] = useState(channels[0]?.id ?? '')
  const [at, setAt] = useState(defaultTime)
  const [text, setText] = useState('')
  const [question, setQuestion] = useState('“Book” so‘zining ko‘plik shakli qaysi?')
  const [options, setOptions] = useState(['Bookes', 'Books', 'Bookies', 'Book’s'])
  const [correct, setCorrect] = useState(1)
  const [queue, setQueue] = useState<Scheduled[]>([
    { id: 'q1', kind: 'text', channel: 'Ilm Nuri | Ingliz tili', at: 'Bugun, 18:00', title: 'Kunlik 5 ta yangi so‘z' },
  ])
  const [video, setVideo] = useState<QuizVideo | null>(null)
  const [pending, startTransition] = useTransition()

  const channelName = channels.find((c) => c.id === channel)?.name ?? ''
  const quizValid = question.trim().length >= 5 && options.every((o) => o.trim())

  const schedule = (event: React.FormEvent) => {
    event.preventDefault()
    if (kind === 'quiz' ? !quizValid : text.trim().length < 3) return notify('Maydonlarni to‘ldiring')
    if (new Date(at).getTime() < Date.now()) return notify('Kelajakdagi vaqtni tanlang')
    setQueue((list) => [
      ...list,
      {
        id: crypto.randomUUID(),
        kind,
        channel: channelName,
        at: new Date(at).toLocaleString('uz-UZ', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }),
        title: kind === 'quiz' ? question : text.slice(0, 60),
      },
    ])
    setText('')
    notify('Rejalashtirildi')
  }

  const makeVideo = () => {
    if (!quizValid) return notify('Savol va 4 ta variantni to‘ldiring')
    if (!consumeLimit()) {
      notify('Limit tugadi · hisobni to‘ldiring')
      return setView('pricing')
    }
    startTransition(async () => {
      const result = await generateQuizVideo({ question, options, correct })
      if (result.ok) setVideo(result.data)
      else {
        addBonus(1)
        notify(result.error)
      }
    })
  }

  return (
    <div className="flex flex-col gap-5">
      <Panel title="Post va Test rejalashtirish">
        <form onSubmit={schedule} className="flex flex-col gap-3">
          <Segmented options={KINDS} value={kind} onChange={setKind} label="Post turi" />

          <div className="grid grid-cols-2 gap-2">
            <Field label="Kanal" htmlFor="sch-channel">
              <select id="sch-channel" value={channel} onChange={(e) => setChannel(e.target.value)} className={inputClass}>
                {channels.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Vaqt" htmlFor="sch-time">
              <input id="sch-time" type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} className={inputClass} />
            </Field>
          </div>

          {kind === 'quiz' ? (
            <fieldset className="flex flex-col gap-2">
              <Field label="Savol" htmlFor="quiz-q">
                <input id="quiz-q" value={question} maxLength={300} onChange={(e) => setQuestion(e.target.value)} className={inputClass} />
              </Field>
              <legend className="sr-only">Javob variantlari, to‘g‘risini belgilang</legend>
              {options.map((option, i) => (
                <div key={LETTERS[i]} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCorrect(i)}
                    aria-label={`${LETTERS[i]} variantini to‘g‘ri javob deb belgilash`}
                    aria-pressed={correct === i}
                    className={cn(
                      'flex size-10 shrink-0 items-center justify-center rounded-xl font-heading text-sm font-bold transition-colors',
                      correct === i ? 'bg-success text-primary-foreground' : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {correct === i ? <Check className="size-4" /> : LETTERS[i]}
                  </button>
                  <input
                    aria-label={`${LETTERS[i]} variant`}
                    value={option}
                    maxLength={120}
                    onChange={(e) => setOptions((list) => list.map((o, idx) => (idx === i ? e.target.value : o)))}
                    className={inputClass}
                  />
                </div>
              ))}
            </fieldset>
          ) : (
            <Field label={kind === 'voice' ? 'Ovozli post uchun matn (AI diktor o‘qiydi)' : 'Post matni'} htmlFor="sch-text">
              <textarea id="sch-text" value={text} onChange={(e) => setText(e.target.value)} rows={4} className={inputClass + ' resize-y leading-relaxed'} />
            </Field>
          )}

          <div className="flex gap-2">
            <button type="submit" className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground">
              <CalendarClock className="size-4" aria-hidden />
              Rejalashtirish
            </button>
            {kind === 'quiz' && (
              <button
                type="button"
                onClick={makeVideo}
                disabled={pending}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-cta py-3 text-sm font-semibold text-cta-foreground disabled:opacity-60"
              >
                {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Clapperboard className="size-4" aria-hidden />}
                15s Viktorina Videosi
              </button>
            )}
          </div>
        </form>

        {video && kind === 'quiz' && (
          <div className="flex flex-col gap-2 rounded-xl bg-accent p-3 text-sm text-accent-foreground">
            <span className="text-xs font-bold uppercase tracking-wide">Viktorina video ssenariysi</span>
            {[
              ['0–3s', video.intro],
              ['3–12s', video.countdown],
              ['12–15s', video.reveal],
            ].map(([time, line]) => (
              <p key={time} className="leading-relaxed">
                <span className="mr-2 font-mono text-xs font-bold">{time}</span>
                {line}
              </p>
            ))}
            <p className="text-xs leading-relaxed opacity-80">{video.caption}</p>
          </div>
        )}
      </Panel>

      <Panel title="Navbatdagi postlar">
        {queue.length === 0 ? (
          <p className="text-sm text-muted-foreground">Rejalashtirilgan post yo‘q</p>
        ) : (
          <ul className="flex flex-col divide-y">
            {queue.map((item) => (
              <li key={item.id} className="flex items-center gap-3 py-2.5">
                <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">{KIND_LABEL[item.kind]}</span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-medium">{item.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {item.channel} · {item.at}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setQueue((list) => list.filter((q) => q.id !== item.id))}
                  aria-label="Navbatdan o‘chirish"
                  className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  )
}
