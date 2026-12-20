'use client'
import { useEffect, useState, useRef } from 'react'
import { saveProject, openProject, removeProject } from '@/lib/studio-storage'
import { captionClip } from '@/app/ai-actions'
import {
  type Project,
  type Clip,
  render,
  still,
  position,
  duration,
  lengthOf,
  loadMedia,
  subtitles,
} from '@/lib/montage'
import { useSmm } from '@/lib/smm-store'

const initial: Project = { clips: [], music: '', mix: 0.18, offset: 0, title: '', color: '#ffffff', fit: true }
const uid = () => crypto.randomUUID()
const sec = (n: number) => n.toFixed(2)
const btn = 'rounded-xl border px-3 py-2 font-semibold hover:bg-accent disabled:opacity-40'
function download(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}
export function VideoStudio() {
  const { notify, brandIndex, brand, account } = useSmm()
  // Preserve existing local drafts while separating restored accounts on shared devices.
  const storageKey=account?.restored ? account.storageScope+':'+brandIndex : brandIndex
  const canvas = useRef<HTMLCanvasElement>(null),
    urls = useRef<string[]>([]),
    job = useRef<AbortController | null>(null)
  const [history, set] = useState({ past: [] as Project[], p: initial, future: [] as Project[] })
  const { past, p, future } = history,
    { clips } = p
  const [time, jump] = useState(0),
    [busy, lock] = useState(''),
    [ratio, shape] = useState('9:16'),
    [size, resize] = useState(720)
  const [file, save] = useState<Blob>()
  const total = duration(clips)
  const { c, source, at } = clips.length ? position(clips, time) : { c: null, source: 0, at: 0 }
  const i = c ? clips.indexOf(c) : 0
  const w = ratio === '16:9' ? (size * 16) / 9 : size,
    h = ratio === '9:16' ? (size * 16) / 9 : size
  function url(f: Blob) {
    const u = URL.createObjectURL(f)
    urls.current.push(u)
    return u
  }
  useEffect(
    () => () => {
      job.current?.abort()
      urls.current.forEach((u) => URL.revokeObjectURL(u))
    },
    [],
  )
  useEffect(() => {
    if (busy || !canvas.current || !clips.length) return
    const ctrl = new AbortController()
    const t = setTimeout(
      () =>
        void still(canvas.current!, p, time, ctrl.signal, brand).catch(() => {
          if (!ctrl.signal.aborted) notify('Kadr ochilmadi')
        }),
      60,
    )
    return () => {
      clearTimeout(t)
      ctrl.abort()
    }
  }, [busy, time, p, w, h, notify, clips,brand])
  function edit(change: Partial<Project>, t = time) {
    const next = { ...p, ...change }
    set({ past: [...past.slice(-39), p], p: next, future: [] })
    jump(Math.min(duration(next.clips), Math.max(0, t)))
    save(undefined)
  }
  function patch(change: Partial<Clip>, t = time) {
    edit({ clips: clips.map((x) => (x === c ? { ...x, ...change } : x)) }, t)
  }
  function move(n: number) {
    const next = [...clips]
    next.splice(n, 0, ...next.splice(i, 1))
    edit({ clips: next }, duration(next.slice(0, n)) + 0.001)
  }
  async function add(files: File[], music = false) {
    if (!files.length) return
    lock('Yuklanmoqda')
    try {
      const next = [...clips]
      for (const f of files) {
        const u = url(f),
          v = await loadMedia(u, undefined, music)
        if (music) {
          edit({ music: u })
          return
        }
        next.push({
          id: uid(),
          url: u,
          name: f.name,
          duration: v.duration,
          start: 0,
          end: v.duration,
          speed: 1,
          volume: 1,
          rotate: 0,
          brightness: 100,
          filter: 'contrast(100%)',
          zoom: 1,
          cues: [],
        })
      }
      edit({ clips: next }, total)
    } catch {
      notify('Fayl ochilmadi. Boshqa formatni tanlang.')
    } finally {
      lock('')
    }
  }
  async function local(action: 'save' | 'open' | 'remove') {
    if (
      action !== 'open' &&
      !confirm(
        action === 'save'
          ? 'Shu brend uchun qurilmadagi nusxa yangilansinmi?'
          : 'Qurilmadagi saqlangan nusxa o‘chirilsinmi?',
      )
    )
      return
    lock('Qurilma')
    try {
      if (action === 'save') {
        await saveProject(storageKey, p, ratio, size)
        notify('Shu brauzerga saqlandi')
      } else if (action === 'remove') {
        await removeProject(storageKey)
        notify('Nusxa o‘chirildi')
      } else {
        const draft = await openProject(storageKey, url)
        if (!draft) return notify('Saqlangan nusxa topilmadi')
        edit(draft.p, 0)
        shape(draft.ratio)
        resize(draft.size)
      }
    } catch {
      notify('Qurilma xotirasi va brauzer ruxsatlarini tekshiring')
    } finally {
      lock('')
    }
  }
  async function run(mode: 'play' | 'export' | 'audio') {
    if (!c || job.current) return
    const ctrl = (job.current = new AbortController())
    lock(mode === 'play' ? 'Ijro' : mode === 'audio' ? 'AI subtitr' : 'Eksport')
    if (mode === 'export') save(undefined)
    try {
      const audio = mode === 'audio'
      const blob = await render(
        canvas.current!,
        audio ? { ...p, clips: [c] } : p,
        mode === 'play' && time < total - 0.05 ? time : 0,
        mode,
        ctrl.signal,
        (n) => jump(audio ? at + n : n),
        brand,
      )
      if (!blob || ctrl.signal.aborted) return
      if (audio) {
        const form = new FormData()
        form.set('audio', blob, 'clip.' + blob.type.split('/')[1])
        const result = await captionClip(form)
        if (ctrl.signal.aborted) return
        if (!result.ok) throw Error(result.error)
        const cues = result.data
          .map((q) => ({ ...q, start: c.start + q.start, end: Math.min(c.end, c.start + q.end) }))
          .filter((q) => q.start < q.end)
        if (!cues.length) throw Error('Vaqtlar mos kelmadi')
        patch({ cues }, at + 0.001)
      } else save(blob)
    } catch (e) {
      if (!ctrl.signal.aborted) notify(e instanceof Error ? e.message : 'Xatolik')
    } finally {
      job.current = null
      lock('')
    }
  }
  const range = (label: string, n: number, min: number, max: number, step: number, fn: (x: number) => void) => (
    <label className="grid gap-1">
      {label} · {sec(n)}
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={n}
        onChange={(e) => fn(+e.target.value)}
      />
    </label>
  )
  return (
    <section className="mx-auto max-w-5xl space-y-4 text-sm [&_input]:min-w-0 [&_input]:accent-primary [&_select]:rounded-lg [&_select]:border [&_select]:bg-card [&_select]:p-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">AI Video Studiya</h1>
        {busy && (
          <button className={btn} onClick={() => job.current?.abort()} disabled={!job.current}>
            {busy} · To‘xtatish
          </button>
        )}
      </div>
      <fieldset disabled={!!busy} className="grid min-w-0 gap-4 lg:grid-cols-[1fr_1.1fr]">
        <div className="min-w-0 space-y-3">
          <div className="grid h-[38vh] place-items-center overflow-hidden rounded-2xl bg-[#10121c] text-white">
            <canvas ref={canvas} width={w} height={h} className={c ? 'max-h-[38vh] max-w-full' : 'hidden'} />
            {!c && (
              <label className="cursor-pointer p-5 text-center text-lg" htmlFor="clips">
                ＋ Video tanlang
                <br />
                <small>Bir nechta klipni birlashtiring</small>
              </label>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className={btn + ' cursor-pointer'}>
              ＋ Video
              <input
                className="sr-only"
                id="clips"
                type="file"
                multiple
                accept="video/*"
                onChange={(e) => {
                  void add(Array.from(e.target.files || []))
                  e.target.value = ''
                }}
              />
            </label>
            <label className={btn + ' cursor-pointer'}>
              Kamera
              <input
                type="file"
                className="sr-only"
                accept="video/*"
                capture="environment"
                onChange={(e) => {
                  void add(Array.from(e.target.files || []))
                  e.target.value = ''
                }}
              />
            </label>
            <button className={btn} disabled={!c} onClick={() => run('play')}>
              ▶ Ijro
            </button>
            <button
              className={btn}
              disabled={!past.length}
              onClick={() => {
                set({ past: past.slice(0, -1), p: past.at(-1)!, future: [p, ...future] })
                jump(0)
                save(undefined)
              }}
            >
              ↶ Ortga
            </button>
            <button
              className={btn}
              disabled={!future.length}
              onClick={() => {
                set({ past: [...past, p], p: future[0], future: future.slice(1) })
                jump(0)
                save(undefined)
              }}
            >
              ↷ Qaytarish
            </button>
          </div>
          {range('Vaqt (s) / ' + sec(total), time, 0, total, 0.01, jump)}
          <div className="flex gap-1 overflow-x-auto">
            {clips.map((x, j) => (
              <button
                key={x.id}
                className={
                  'min-w-24 truncate rounded-lg p-2 text-left ' +
                  (c === x ? 'bg-primary text-primary-foreground' : 'bg-muted')
                }
                style={{ flexGrow: lengthOf(x) }}
                onClick={() => jump(duration(clips.slice(0, j)) + 0.001)}
              >
                {j + 1} · {sec(lengthOf(x))} s<br />
                {x.name}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Kadr"
              value={ratio}
              onChange={(e) => {
                shape(e.target.value)
                save(undefined)
              }}
            >
              {['9:16', '1:1', '16:9'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <select
              aria-label="Sifat"
              value={size}
              onChange={(e) => {
                resize(+e.target.value)
                save(undefined)
              }}
            >
              {[360, 720, 1080].map((n) => (
                <option key={n} value={n}>
                  {n}p
                </option>
              ))}
            </select>
            <button
              disabled={!c}
              className="rounded-xl bg-primary px-4 py-2 font-bold text-primary-foreground disabled:opacity-40"
              onClick={() => run('export')}
            >
              Eksport
            </button>
            {file && (
              <button className={btn} onClick={() => download(file, 'studio.' + file.type.split('/')[1])}>
                Yuklab olish · {file.type}
              </button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Chiqishdan oldin montajni saqlang. Har brend uchun shu brauzerda bitta nusxa saqlanadi. Eksport
            davomida oynani ochiq tuting. MP4 yoki WebM formatini brauzer tanlaydi.
          </p>
          <div className="flex flex-wrap gap-2">
            <button className={btn} disabled={!c} onClick={() => local('save')}>
              Montajni saqlash
            </button>
            <button className={btn} onClick={() => local('open')}>
              Nusxani ochish
            </button>
            <button className={btn} onClick={() => local('remove')}>
              Nusxani o‘chirish
            </button>
          </div>
        </div>
        <div className="min-w-0 space-y-4 rounded-2xl border bg-card p-4">
          {c && (
            <>
              <h2 className="truncate font-bold">
                {i + 1}. {c.name}
              </h2>
              <div className="flex flex-wrap gap-1">
                <button className={btn} disabled={!i} onClick={() => move(i - 1)}>
                  ← Chapga
                </button>
                <button
                  className={btn}
                  disabled={source - c.start < 0.1 || c.end - source < 0.1}
                  onClick={() =>
                    edit(
                      {
                        clips: clips.flatMap((x) =>
                          x === c
                            ? [
                                { ...c, end: source },
                                { ...c, id: uid(), start: source },
                              ]
                            : [x],
                        ),
                      },
                      time + 0.001,
                    )
                  }
                >
                  ✂ Bo‘lish
                </button>
                <button className={btn} disabled={i === clips.length - 1} onClick={() => move(i + 1)}>
                  O‘ngga →
                </button>
                <button className={btn} onClick={() => edit({ clips: clips.filter((x) => x !== c) }, at)}>
                  Olib tashlash
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {range('Boshi', c.start, 0, c.end - 0.1, 0.01, (start) => patch({ start }, at + 0.001))}
                {range('Oxiri', c.end, c.start + 0.1, c.duration, 0.01, (end) =>
                  patch({ end }, at + (end - c.start) / c.speed - 0.02),
                )}
                {range('Tezlik', c.speed, 0.5, 2, 0.25, (speed) =>
                  patch({ speed }, at + (source - c.start) / speed),
                )}
                {range('Klip ovozi', c.volume, 0, 1, 0.01, (volume) => patch({ volume }))}
                {range('Yorug‘lik', c.brightness, 40, 170, 1, (brightness) => patch({ brightness }))}
                {range('Masshtab', c.zoom, 1, 3, 0.05, (zoom) => patch({ zoom }))}
              </div>
              <div className="flex flex-wrap gap-2">
                <button className={btn} onClick={() => patch({ rotate: (c.rotate + 90) % 360 })}>
                  ↻ 90°
                </button>
                <button className={btn} onClick={() => edit({ fit: !p.fit })}>
                  {p.fit ? 'To‘ldirish' : 'Sig‘dirish'}
                </button>
                <select aria-label="Filtr" value={c.filter} onChange={(e) => patch({ filter: e.target.value })}>
                  <option value="contrast(100%)">Tabiiy</option>
                  <option value="grayscale(100%)">Oq-qora</option>
                  <option value="sepia(45%)">Iliq</option>
                  <option value="saturate(160%)">Yorqin</option>
                </select>
              </div>
            </>
          )}
          <label className="block font-semibold">
            Fon musiqasi
            <input
              className="mt-2 block w-full text-xs"
              type="file"
              accept="audio/*"
              onChange={(e) => {
                void add(Array.from(e.target.files || []), true)
                e.target.value = ''
              }}
            />
          </label>
          {p.music && (
            <>
              {range('Fon ovozi', p.mix, 0, 1, 0.01, (mix) => edit({ mix }))}
              {range('Musiqa boshi (s)', p.offset, 0, 180, 0.1, (offset) => edit({ offset }))}
              <button className={btn} onClick={() => edit({ music: '' })}>
                Musiqani olib tashlash
              </button>
            </>
          )}
          <input
            className="w-full rounded-lg border p-2"
            placeholder="Video sarlavhasi"
            maxLength={80}
            value={p.title}
            onChange={(e) => edit({ title: e.target.value })}
          />
          {c && (
            <>
              <div className="flex flex-wrap gap-2">
                <button
                  className={btn}
                  onClick={() =>
                    patch({
                      cues: [
                        ...c.cues,
                        { start: Math.min(source, c.end - 0.1), end: Math.min(source + 3, c.end), text: '' },
                      ],
                    })
                  }
                >
                  ＋ Subtitr
                </button>
                <input
                  type="color"
                  aria-label="Matn rangi"
                  value={p.color}
                  onChange={(e) => edit({ color: e.target.value })}
                />
                <button className={btn} onClick={() => run('audio')}>
                  AI subtitr · 1 limit
                </button>
                <button
                  className={btn}
                  disabled={!subtitles(clips)}
                  onClick={() => download(new Blob([subtitles(clips)]), 'studio.srt')}
                >
                  SRT ↓
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                AI tanlangan klip ovozini serverga yuboradi va subtitrlarini almashtiradi. Vaqtlar asl klip
                soniyalarida. Natijani tekshiring.
              </p>
              {c.cues.map((q, j) => (
                <div key={j} className="grid grid-cols-[1fr_1fr_auto] gap-1">
                  <input
                    className="col-span-3 rounded border p-2"
                    placeholder="Subtitr matni"
                    maxLength={160}
                    value={q.text}
                    onChange={(e) =>
                      patch({ cues: c.cues.map((a) => (a === q ? { ...a, text: e.target.value } : a)) })
                    }
                  />
                  {(['start', 'end'] as const).map((k) => (
                    <input
                      key={k}
                      aria-label={k}
                      type="number"
                      min={0}
                      max={c.duration}
                      step=".01"
                      value={+sec(q[k])}
                      onChange={(e) =>
                        patch({
                          cues: c.cues.map((a) =>
                            a === q ? { ...a, [k]: Math.min(c.duration, Math.max(0, +e.target.value)) } : a,
                          ),
                        })
                      }
                    />
                  ))}
                  <button className={btn} onClick={() => patch({ cues: c.cues.filter((a) => a !== q) })}>
                    ×
                  </button>
                  {q.start >= q.end && <small className="col-span-3">Tugash vaqtini tekshiring</small>}
                </div>
              ))}
            </>
          )}
        </div>
      </fieldset>
    </section>
  )
}
