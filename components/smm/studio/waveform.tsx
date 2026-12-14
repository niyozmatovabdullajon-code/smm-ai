import { cn } from '@/lib/utils'

const heights = (seed: number, count: number) =>
  Array.from({ length: count }, (_, i) => 25 + Math.abs(Math.sin(i * 0.9 + seed) * Math.cos(i * 0.37 + seed * 2)) * 75)

export function Waveform({
  seed = 1,
  count = 28,
  active = false,
  progress,
  className,
}: {
  seed?: number
  count?: number
  active?: boolean
  progress?: number
  className?: string
}) {
  return (
    <div className={cn('flex h-6 items-center gap-0.5', className)} aria-hidden>
      {heights(seed, count).map((h, i) => {
        const played = progress !== undefined && i / count <= progress
        return (
          <span
            key={i}
            className={cn(
              'w-0.5 flex-1 rounded-full',
              played || active ? 'bg-primary' : 'bg-muted-foreground/40',
              active && 'animate-wave',
            )}
            style={{ height: `${h}%`, animationDelay: active ? `${(i % 7) * 0.09}s` : undefined }}
          />
        )
      })}
    </div>
  )
}
