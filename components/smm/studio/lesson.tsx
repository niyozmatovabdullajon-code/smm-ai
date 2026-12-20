'use client'
import { useEffect, useRef, useState } from 'react'
import { Download, Clapperboard, Sparkles } from 'lucide-react'
import { lessonSlides, redeemBonus } from '@/app/business-actions'
import { useSmm } from '@/lib/smm-store'
import { frame, recordLesson, stampFor, type Slide } from '@/lib/shorts'

export function Bonus() {
  const [msg, set] = useState('')
  return (
    <details className="cab-card">
      <summary>Bonus kodi</summary>
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault()
          const code = String(new FormData(e.currentTarget).get('code'))
          try {
            set(await redeemBonus(code))
          } catch {
            set('Kodni qayta tekshiring.')
          }
        }}
      >
        <label>
          Bot bergan bir martalik kod
          <input name="code" required />
        </label>
        <button className="cab-btn cab-main">Bonusni olish</button>
        <p role="status">{msg}</p>
      </form>
    </details>
  )
}
export function Lesson() {
  const { brand } = useSmm()
  const canvas = useRef<HTMLCanvasElement>(null),
    abort = useRef<AbortController | null>(null)
  const [slides, set] = useState<Slide[]>([]),
    [seconds, time] = useState(5),
    [index, pick] = useState(0),
    [busy, lock] = useState(false),
    [msg, say] = useState(''),
    [progress, percent] = useState(-1),
    [file, choose] = useState<File>(),
    [video, result] = useState<{ url: string; ext: string }>()
  useEffect(
    () => () => {
      if (video) URL.revokeObjectURL(video.url)
    },
    [video],
  )
  useEffect(() => () => abort.current?.abort(), [])
  useEffect(() => {
    if (!slides.length || busy) return
    let live = true
    stampFor(brand)
      .then((stamp) => {
        if (live && canvas.current) frame(canvas.current, slides, (index + 0.5) * seconds, seconds, stamp)
      })
      .catch(() => say('Logotipni tekshiring.'))
    return () => {
      live = false
    }
  }, [brand, slides, index, seconds, busy])
  async function render() {
    if (slides.some((s) => !s.title.trim() || !s.body.trim())) return say('Barcha slaydlarni to‘ldiring.')
    lock(true)
    result(undefined)
    percent(0)
    say('')
    const c = (abort.current = new AbortController())
    try {
      const blob = await recordLesson(canvas.current!, slides, seconds, brand, file, percent, c.signal)
      result({ url: URL.createObjectURL(blob), ext: blob.type.includes('mp4') ? 'mp4' : 'webm' })
    } catch {
      say(
        c.signal.aborted
          ? 'Eksport bekor qilindi.'
          : 'Eksport bajarilmadi. Audio fayl va MediaRecorder qo‘llovini tekshiring.',
      )
    } finally {
      percent(-1)
      lock(false)
    }
  }
  return (
    <section className="cab-card space-y-4">
      <h2 className="flex items-center gap-2">
        <Clapperboard className="text-primary" />
        Tezkor video dars
      </h2>
      <p>9:16 · 720 × 1280 · 4–6 slayd</p>
      <fieldset className="min-w-0 space-y-4" disabled={busy}>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault()
            const text = String(new FormData(e.currentTarget).get('source'))
            lock(true)
            say('Slaydlar tayyorlanmoqda…')
            try {
              const r = await lessonSlides(text)
              if ('slides' in r) {
                set(r.slides)
                pick(0)
                say('')
                result(undefined)
              } else say(r.error)
            } catch {
              say('Gemini bilan aloqa uzildi.')
            } finally {
              lock(false)
            }
          }}
        >
          <label>
            Qoida yoki test tahlili
            <textarea
              rows={5}
              name="source"
              minLength={5}
              maxLength={20000}
              required
              placeholder="Dars matnini joylashtiring…"
            />
          </label>
          <div className="grid gap-2 md:grid-cols-2">
            <button className="cab-btn cab-main">
              <Sparkles />
              AI slaydlar · 1 limit
            </button>
            <button
              type="button"
              className="cab-btn"
              onClick={() => {
                pick(0)
                set(Array.from({ length: 4 }, () => ({ title: '', body: '' })))
                result(undefined)
                say('')
              }}
            >
              Qo‘lda yozish
            </button>
          </div>
        </form>
        {!!slides.length && (
          <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
            <canvas
              ref={canvas}
              width={720}
              height={1280}
              className="mx-auto w-full max-w-[300px] rounded-3xl"
            />
            <div className="min-w-0 space-y-3">
              <div className="grid grid-cols-3 gap-2">
                {slides.map((_, i) => (
                  <button
                    key={i}
                    className="cab-btn"
                    aria-label={'Slayd ' + (i + 1)}
                    aria-pressed={index === i}
                    onClick={() => pick(i)}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
              {(['title', 'body'] as const).map((k) => (
                <label key={k} className="block">
                  {k === 'title' ? 'Slayd sarlavhasi' : 'Slayd matni'}
                  <textarea
                    rows={k === 'title' ? 2 : 4}
                    maxLength={k === 'title' ? 38 : 140}
                    value={slides[index][k]}
                    onChange={(e) => {
                      result(undefined)
                      set(slides.map((s, i) => (i === index ? { ...s, [k]: e.target.value } : s)))
                    }}
                  />
                </label>
              ))}
              <label className="block">
                Har slayd · {seconds} soniya
                <input
                  className="block min-h-12 w-full"
                  type="range"
                  min={3}
                  max={12}
                  value={seconds}
                  onChange={(e) => {
                    time(+e.target.value)
                    result(undefined)
                  }}
                />
              </label>
              <label className="block">
                Fon musiqasi · fayl tanlamasangiz tayyor kuy ishlatiladi
                <input
                  className="block min-h-16 w-full rounded-2xl bg-accent p-3"
                  type="file"
                  accept="audio/*"
                  onChange={(e) => {
                    choose(e.target.files?.[0])
                    result(undefined)
                  }}
                />
              </label>
              <button className="cab-btn cab-main w-full" onClick={render}>
                Video tayyorlash · {seconds * slides.length} s
              </button>
            </div>
          </div>
        )}
      </fieldset>
      {progress >= 0 && (
        <div className="space-y-2">
          <p>Oynani ochiq qoldiring · {progress}%</p>
          <progress className="w-full" max={100} value={progress} />
          <button className="cab-btn" onClick={() => abort.current?.abort()}>
            Bekor qilish
          </button>
        </div>
      )}
      <p role="status">{msg}</p>
      {video && (
        <>
          <video controls playsInline className="mx-auto max-h-[480px] w-full rounded-2xl" src={video.url} />
          <a className="cab-btn cab-main w-full" download={'Dars.' + video.ext} href={video.url}>
            <Download />
            Yuklab olish · {video.ext.toUpperCase()}
          </a>
        </>
      )}
    </section>
  )
}
