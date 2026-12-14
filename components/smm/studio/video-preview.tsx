'use client'

import { useEffect, useRef } from 'react'
import Image from 'next/image'
import { Pause, Play } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Subtitle } from '@/lib/smm-data'

export const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export function SubtitleText({ subtitle, emphasis }: { subtitle: Subtitle; emphasis: boolean }) {
  return (
    <>
      {subtitle.text.split(' ').map((word, i) => {
        const tone = emphasis ? subtitle.highlights[i] : undefined
        return (
          <span key={i} className={cn(tone === 'yellow' && 'text-highlight', tone === 'red' && 'text-cta')}>
            {word}{' '}
          </span>
        )
      })}
    </>
  )
}

export function VideoPreview({
  videoUrl,
  stream,
  time,
  duration,
  playing,
  onTogglePlay,
  onSeek,
  subtitle,
  emphasis,
  hook,
  segment,
  mirrored,
}: {
  videoUrl: string | null
  stream: MediaStream | null
  time: number
  duration: number
  playing: boolean
  onTogglePlay: () => void
  onSeek: (t: number) => void
  subtitle: Subtitle | null
  emphasis: boolean
  hook: string
  segment: 'intro' | 'main' | 'outro'
  mirrored?: boolean
}) {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    if (stream) {
      video.srcObject = stream
      video.play().catch(() => {})
    } else {
      video.srcObject = null
    }
  }, [stream])

  useEffect(() => {
    const video = videoRef.current
    if (!video || stream || !videoUrl) return
    if (playing) video.play().catch(() => {})
    else video.pause()
  }, [playing, stream, videoUrl])

  useEffect(() => {
    const video = videoRef.current
    if (!video || stream || !videoUrl || !Number.isFinite(video.duration)) return
    if (Math.abs(video.currentTime - time) > 0.6) video.currentTime = Math.min(time, video.duration)
  }, [time, stream, videoUrl])

  const showHook = time < 3 && hook

  return (
    <div className="flex flex-col gap-3">
      <div className="relative mx-auto aspect-[9/16] w-full max-w-64 overflow-hidden rounded-2xl bg-foreground shadow-xl">
        {stream || videoUrl ? (
          <video
            ref={videoRef}
            src={stream ? undefined : (videoUrl ?? undefined)}
            muted
            playsInline
            className={cn('size-full object-cover', mirrored && '-scale-x-100')}
          />
        ) : (
          <Image src="/images/studio-frame.png" alt="Namuna video kadri: bloger kamera oldida gapirmoqda" fill sizes="256px" className="object-cover" priority />
        )}

        {segment !== 'main' && (
          <div className="absolute inset-0 flex items-center justify-center bg-primary/85 p-4 text-center">
            <p className="font-heading text-2xl font-extrabold text-primary-foreground">{segment === 'intro' ? 'SMM.AI' : 'Obuna bo‘ling!'}</p>
          </div>
        )}

        {showHook && segment === 'main' && (
          <p className="absolute inset-x-3 top-4 rounded-lg bg-cta px-2 py-1 text-center text-sm font-extrabold text-cta-foreground">{hook}</p>
        )}

        {subtitle && segment === 'main' && (
          <p className="caption-shadow absolute inset-x-3 bottom-16 text-center font-heading text-lg font-extrabold leading-tight text-primary-foreground">
            <SubtitleText subtitle={subtitle} emphasis={emphasis} />
          </p>
        )}

        {stream && (
          <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-md bg-destructive px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
            <span className="size-1.5 animate-pulse rounded-full bg-primary-foreground" aria-hidden />
            JONLI
          </span>
        )}
      </div>

      {!stream && (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={playing ? 'Pauza' : 'Ijro etish'}
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
          >
            {playing ? <Pause className="size-4" /> : <Play className="size-4 translate-x-px" />}
          </button>
          <input
            type="range"
            min={0}
            max={duration}
            step={0.1}
            value={time}
            onChange={(e) => onSeek(Number(e.target.value))}
            aria-label="Video vaqti"
            className="flex-1 accent-primary"
          />
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {formatTime(time)} / {formatTime(duration)}
          </span>
        </div>
      )}
    </div>
  )
}
