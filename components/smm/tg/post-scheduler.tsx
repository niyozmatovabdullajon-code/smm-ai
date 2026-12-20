import { useRef, useState } from 'react'
import { usePanelAi, useSmm } from '@/lib/smm-store'
import { generateQuizVideo, type QuizVideo } from '@/app/ai-actions'
import type { Dashboard } from '@/app/telegram-actions'
import type { Controls } from './tg-admin'
import { Panel, inputClass } from '../ui'

const kinds = { text: 'Matnli post', photo: 'Rasm', quiz: 'Viktorina', poll: 'So‘rovnoma' }
const labels: Record<string, string> = {
  queued: 'Navbatda',
  sending: 'Yuborilmoqda',
  failed: 'Rad etildi',
  empty: 'Limit yetmadi',
  unknown: 'Tasdiq olinmadi. Kanalni tekshiring',
}
const button = 'min-h-11 rounded-xl border p-2 text-sm font-semibold disabled:opacity-50'

export function PostScheduler({ jobs, busy, submit }: Controls & { jobs: Dashboard['jobs'] }) {
  const { draft, notify } = useSmm()
  const [kind, setKind] = useState('text')
  const [text, setText] = useState('')
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState(['', '', '', ''])
  const [correct, setCorrect] = useState(0)
  const [video, setVideo] = useState<QuizVideo>()
  const { run, busy: generating } = usePanelAi('quiz')
  const job = useRef('')
  const poll = kind === 'quiz' || kind === 'poll'
  return (
    <div className="grid min-w-0 gap-4">
      <Panel title="Kanal yurituvchisi">
        <form
          className="grid min-w-0 gap-3 text-sm"
          onChange={() => {
            job.current = ''
          }}
          onSubmit={async (e) => {
            e.preventDefault()
            const el = e.currentTarget
            const form = new FormData(el)
            const action = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement)?.value
            if (!action || (action === 'schedule' && !form.get('at'))) return notify('Yuborish vaqtini tanlang.')
            job.current ||= crypto.randomUUID()
            form.set('action', action)
            form.set('job', job.current)
            if (await submit(form)) {
              job.current = ''
              setText('')
              setQuestion('')
              setOptions(['', '', '', ''])
              setVideo(undefined)
              const file = el.querySelector<HTMLInputElement>('input[type=file]')
              if (file) file.value = ''
            }
          }}
        >
          <fieldset disabled={busy} className="grid min-w-0 gap-3">
            <select
              name="kind"
              aria-label="Post turi"
              className={inputClass}
              value={kind}
              onChange={(e) => setKind(e.target.value)}
            >
              {Object.entries(kinds).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
            {poll ? (
              <>
                <input
                  required
                  className={inputClass}
                  name="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  maxLength={300}
                  placeholder="Savol"
                  aria-label="Savol"
                />
                {kind === 'quiz' && <p>To‘g‘ri javobni belgilang</p>}
                {options.map((opt, i) => (
                  <label key={i} className="flex min-w-0 items-center gap-2">
                    {kind === 'quiz' && (
                      <input
                        type="radio"
                        name="correct"
                        value={i}
                        checked={correct === i}
                        onChange={() => setCorrect(i)}
                      />
                    )}
                    <input
                      className={inputClass}
                      name="option"
                      required
                      maxLength={100}
                      placeholder={i + 1 + '-variant'}
                      value={opt}
                      onChange={(e) => setOptions(options.map((v, n) => (i === n ? e.target.value : v)))}
                    />
                  </label>
                ))}
                {kind === 'quiz' && (
                  <button
                    type="button"
                    className={button}
                    disabled={generating || question.trim().length < 5 || options.some((o) => !o.trim())}
                    onClick={() => run(() => generateQuizVideo({ question, options, correct }), setVideo)}
                  >
                    Test ssenariysi · 1 limit
                  </button>
                )}
              </>
            ) : (
              <>
                {kind === 'photo' && (
                  <input
                    className={inputClass}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    name="image"
                    required
                    aria-label="Rasm (3 MB)"
                  />
                )}
                <textarea
                  className={inputClass}
                  name="text"
                  rows={6}
                  required={kind === 'text'}
                  maxLength={kind === 'photo' ? 1024 : 4096}
                  placeholder={kind === 'photo' ? 'Rasm izohi · 1024 belgigacha' : 'Post matni'}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
                {(draft.content || draft.transcript) && (
                  <button
                    className={button}
                    type="button"
                    onClick={() => {
                      job.current = ''
                      setText(draft.content?.telegram || draft.transcript)
                    }}
                  >
                    Ovoz studiyasidan matn olish
                  </button>
                )}
              </>
            )}
            <label>
              Toshkent vaqti (UTC+5)
              <input className={inputClass} type="datetime-local" name="at" />
            </label>
            <button className={button} value="schedule" type="submit">
              Rejalashtirish
            </button>
            <button className={button + ' bg-primary text-primary-foreground'} type="submit" value="send">
              Hozir yuborish
            </button>
            <p className="text-xs text-muted-foreground">Telegram tasdiqlagan har bir post uchun 1 limit sarflanadi.</p>
          </fieldset>
        </form>
        {video && kind === 'quiz' && (
          <p className="whitespace-pre-line text-sm">
            {[video.intro, video.countdown, video.reveal, video.caption].join('\n')}
          </p>
        )}
      </Panel>
      <Panel title="Navbat va tarix">
        {!jobs.length && <p className="text-sm">Hozircha post yo‘q</p>}
        {jobs.map((j) => (
          <div key={j.id} className="grid min-w-0 gap-1 border-t pt-2 text-sm">
            <strong className="truncate">{j.title}</strong>
            <span>
              {new Date(j.due).toLocaleString('en-GB', { timeZone: 'Asia/Tashkent' })} ·{' '}
              {j.message_id ? 'Yuborildi #' + j.message_id : labels[j.state]}
            </span>
            {j.state === 'queued' && (
              <button
                disabled={busy}
                className={button}
                onClick={() => {
                  const form = new FormData()
                  form.set('action', 'cancel')
                  form.set('job', j.id)
                  void submit(form)
                }}
              >
                Bekor qilish
              </button>
            )}
          </div>
        ))}
      </Panel>
    </div>
  )
}
