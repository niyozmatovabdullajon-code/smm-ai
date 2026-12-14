'use client'

import { useEffect, useMemo, useState } from 'react'
import { Download, FileVideo, Glasses, Sparkles, Type, Wand2, Zap } from 'lucide-react'
import { cn } from '@/lib/utils'
import { HOOK_TEMPLATES, INITIAL_SUBTITLES, type Subtitle } from '@/lib/smm-data'
import { useSmm } from '@/lib/smm-store'
import { Switch } from '../profile-view'
import { InputModes, type InputMode } from './input-modes'
import { MusicTrack } from './music-track'
import { SubtitleEditor } from './subtitle-editor'
import { TimelineLayers } from './timeline-layers'
import { VideoPreview } from './video-preview'
import { VoiceSelector } from './voice-selector'

const INTRO = 5
const OUTRO = 8
const DEFAULT_LENGTH = 62

const scriptToSubtitles = (script: string): Subtitle[] =>
  script
    .split(/(?<=[.!?])\s+|\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 30)
    .map((text, i) => ({ id: crypto.randomUUID(), start: i * 4, text: text.slice(0, 120), highlights: {} }))

const formatBytes = (bytes: number) => (bytes > 1e9 ? `${(bytes / 1e9).toFixed(2)} GB` : `${(bytes / 1e6).toFixed(1)} MB`)

export function VideoStudio() {
  const { setView, consumeLimit, addProject, notify, limits } = useSmm()
  const [mode, setMode] = useState<InputMode>('gallery')
  const [file, setFile] = useState<File | null>(null)
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [fullLength, setFullLength] = useState(DEFAULT_LENGTH)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [script, setScript] = useState('')

  const [subtitles, setSubtitles] = useState<Subtitle[]>(INITIAL_SUBTITLES)
  const [emphasis, setEmphasis] = useState(true)
  const [hook, setHook] = useState(HOOK_TEMPLATES[1])
  const [voice, setVoice] = useState('diktor')
  const [trackId, setTrackId] = useState<string | null>('tinch')
  const [volume, setVolume] = useState(18)
  const [intro, setIntro] = useState(true)
  const [outro, setOutro] = useState(true)
  const [trim, setTrim] = useState<[number, number]>([0, DEFAULT_LENGTH])

  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(INTRO + 1)

  const mainLength = trim[1] - trim[0]
  const total = (intro ? INTRO : 0) + mainLength + (outro ? OUTRO : 0)

  const segment: 'intro' | 'main' | 'outro' = intro && time < INTRO ? 'intro' : outro && time >= total - OUTRO ? 'outro' : 'main'
  const mainTime = Math.max(0, time - (intro ? INTRO : 0))
  const sourceTime = trim[0] + Math.min(mainTime, mainLength)

  const activeSubtitle = useMemo(() => {
    const sorted = [...subtitles].sort((a, b) => a.start - b.start)
    return sorted.findLast((s) => s.start <= mainTime && mainTime < s.start + 5) ?? null
  }, [subtitles, mainTime])

  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => {
      setTime((t) => {
        if (t + 0.1 >= total) {
          setPlaying(false)
          return total
        }
        return t + 0.1
      })
    }, 100)
    return () => clearInterval(id)
  }, [playing, total])

  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setVideoUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  useEffect(() => () => stream?.getTracks().forEach((t) => t.stop()), [stream])

  const onFile = (next: File | undefined) => {
    if (!next) return
    if (!next.type.startsWith('video/')) return notify('Faqat video fayl yuklang')
    const probe = document.createElement('video')
    probe.preload = 'metadata'
    probe.onloadedmetadata = () => {
      const length = Math.max(2, Math.round(probe.duration))
      setFullLength(length)
      setTrim([0, length])
      URL.revokeObjectURL(probe.src)
    }
    probe.src = URL.createObjectURL(next)
    setFile(next)
    setTime(0)
    setPlaying(false)
  }

  const connectCamera = async () => {
    setCameraError(null)
    try {
      const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      setStream(media)
    } catch {
      setCameraError('Kameraga ruxsat berilmadi yoki qurilma topilmadi.')
    }
  }

  const disconnectCamera = () => {
    stream?.getTracks().forEach((t) => t.stop())
    setStream(null)
  }

  const changeMode = (next: InputMode) => {
    if (next !== 'glasses') disconnectCamera()
    setMode(next)
  }

  const generateFromScript = () => {
    const next = scriptToSubtitles(script)
    if (next.length === 0) return notify('Avval ssenariy matnini kiriting')
    setSubtitles(next)
    const length = Math.max(8, next.length * 4 + 2)
    setFullLength(length)
    setTrim([0, length])
    setVoice('dublyaj')
    notify(`${next.length} ta subtitr yaratildi`)
  }

  const exportVideo = () => {
    if (!consumeLimit()) {
      notify('Limit tugagan. Tarifni yangilang.')
      return setView('pricing')
    }
    addProject({ title: file?.name.replace(/\.[^.]+$/, '') || hook || 'AI Video', type: 'AI Video Studiya' })
    notify('Video eksport navbatiga qo‘shildi · 1 limit sarflandi')
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-bold">AI Video Studiya</h1>
        <span className="rounded-md bg-muted px-2 py-1 text-xs font-semibold text-muted-foreground">{limits} limit</span>
      </div>

      <InputModes mode={mode} onChange={changeMode} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,20rem)_1fr]">
        <div className="flex flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
          {mode === 'glasses' && (
            <div className="flex items-center justify-between gap-3 rounded-xl border bg-card p-3">
              <div className="flex items-center gap-2">
                <Glasses className={cn('size-5', stream ? 'text-success' : 'text-muted-foreground')} aria-hidden />
                <div className="flex flex-col">
                  <span className="text-sm font-semibold">Ray-Ban Meta / Kamera</span>
                  <span className="text-xs text-muted-foreground">{stream ? 'Ulangan · Jonli oqim (POV)' : 'Ulanmagan'}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={stream ? disconnectCamera : connectCamera}
                className={cn('rounded-lg px-3 py-1.5 text-xs font-semibold', stream ? 'border' : 'bg-primary text-primary-foreground')}
              >
                {stream ? 'Uzish' : 'Ulash'}
              </button>
            </div>
          )}
          {cameraError && (
            <p role="alert" className="text-sm text-destructive">
              {cameraError}
            </p>
          )}

          <VideoPreview
            videoUrl={mode === 'gallery' ? videoUrl : null}
            stream={mode === 'glasses' ? stream : null}
            time={mode === 'gallery' && videoUrl ? sourceTime : time}
            duration={total}
            playing={playing}
            onTogglePlay={() => {
              if (time >= total) setTime(0)
              setPlaying((p) => !p)
            }}
            onSeek={(t) => setTime(Math.min(t, total))}
            subtitle={activeSubtitle}
            emphasis={emphasis}
            hook={hook}
            segment={stream ? 'main' : segment}
          />

          {mode === 'gallery' && (
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed p-3 hover:border-primary">
              <FileVideo className="size-6 shrink-0 text-primary" aria-hidden />
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-semibold">{file ? file.name : 'Galereyadan video yuklash'}</span>
                <span className="text-xs text-muted-foreground">MP4, MOV · 4K gacha</span>
              </div>
              <input type="file" accept="video/*" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
            </label>
          )}

          {mode === 'text' && (
            <div className="flex flex-col gap-2">
              <label htmlFor="script" className="text-sm font-semibold">
                Ssenariy yoki ovozli xabar matni
              </label>
              <textarea
                id="script"
                rows={5}
                value={script}
                onChange={(e) => setScript(e.target.value.slice(0, 2000))}
                placeholder="Masalan: Bizning o‘quv markazimizda yangi kurs boshlandi. Birinchi dars bepul!"
                className="resize-none rounded-xl border bg-card p-3 text-sm leading-relaxed outline-none focus:border-primary"
              />
              <button type="button" onClick={generateFromScript} className="flex items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground">
                <Wand2 className="size-4" aria-hidden />
                Ssenariydan subtitr yaratish
              </button>
            </div>
          )}

          <p className="flex items-center gap-2 rounded-xl border border-cta/40 bg-cta/10 px-3 py-2 text-xs font-semibold text-foreground">
            <Zap className="size-4 shrink-0 text-cta" aria-hidden />
            {file
              ? `Auto-siqish faol: ${formatBytes(file.size)} → ~${formatBytes(file.size * 0.15)} (85% tejaladi · HD)`
              : 'Sifatni saqlab avto-siqish faol (≈85% hajm tejaladi · HD)'}
          </p>
        </div>

        <div className="flex flex-col gap-6">
          <TimelineLayers
            intro={intro}
            outro={outro}
            mainLength={mainLength}
            trimStart={trim[0]}
            trimEnd={trim[1]}
            fullLength={fullLength}
            onToggleIntro={() => setIntro((v) => !v)}
            onToggleOutro={() => setOutro((v) => !v)}
            onTrim={(s, e) => setTrim([s, e])}
          />

          <section aria-labelledby="hook" className="flex flex-col gap-3">
            <h3 id="hook" className="flex items-center gap-1.5 text-sm font-bold">
              <Type className="size-4 text-primary" aria-hidden />
              Sarlavha (Hook) — dastlabki 3 soniya
            </h3>
            <input
              value={hook}
              onChange={(e) => setHook(e.target.value.slice(0, 60))}
              aria-label="Hook matni"
              className="rounded-xl border bg-card px-3 py-2 text-sm outline-none focus:border-primary"
            />
            <div className="flex flex-wrap gap-1.5">
              {HOOK_TEMPLATES.map((template) => (
                <button
                  key={template}
                  type="button"
                  onClick={() => setHook(template)}
                  className={cn('rounded-full border px-3 py-1 text-xs', hook === template ? 'border-primary bg-accent font-semibold text-accent-foreground' : 'text-muted-foreground')}
                >
                  {template}
                </button>
              ))}
            </div>
          </section>

          <div className="flex items-center justify-between rounded-xl border bg-card p-3">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-highlight" aria-hidden />
              <span id="emphasis-label" className="text-sm font-semibold">
                Emotsional urg‘u (Sariq / Qizil)
              </span>
            </div>
            <Switch checked={emphasis} onChange={() => setEmphasis((v) => !v)} labelledBy="emphasis-label" />
          </div>

          <SubtitleEditor
            subtitles={subtitles}
            activeId={activeSubtitle?.id ?? null}
            emphasis={emphasis}
            onChange={setSubtitles}
            onSeek={(start) => setTime(start + (intro ? INTRO : 0))}
          />

          <VoiceSelector value={voice} onChange={setVoice} sample={subtitles.map((s) => s.text).join('. ')} />

          <MusicTrack trackId={trackId} onTrackChange={setTrackId} volume={volume} onVolumeChange={setVolume} progress={total ? time / total : 0} />
        </div>
      </div>

      <div className="sticky bottom-20 z-10 md:bottom-4">
        <button
          type="button"
          onClick={exportVideo}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-4 text-base font-bold text-primary-foreground shadow-lg shadow-primary/30"
        >
          <Download className="size-5" aria-hidden />
          MP4 Yuklab olish (HD) · 1 limit
        </button>
      </div>
    </div>
  )
}
