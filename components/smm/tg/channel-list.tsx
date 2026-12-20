'use client'

import { Clock, Lock, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Panel } from '../ui'
import { Switch } from '../profile-view'

export type Channel = {
  id: string
  name: string
  handle: string
  subscribers: number
  schedule: string
  autoPost: boolean
  vip?: boolean
}

export function ChannelList({ channels, onToggle }: { channels: Channel[]; onToggle: (id: string) => void }) {
  return (
    <Panel title="Namunaviy kanallar" action={<span className="text-xs font-semibold text-success">{channels.filter((c) => c.autoPost).length} ta faol</span>}>
      <ul className="flex flex-col gap-2">
        {channels.map((channel) => (
          <li key={channel.id} className="flex items-center gap-3 rounded-xl border bg-background p-3">
            <span
              className={cn(
                'flex size-10 shrink-0 items-center justify-center rounded-full font-heading text-sm font-bold',
                channel.vip ? 'bg-cta/15 text-cta' : 'bg-primary/10 text-primary',
              )}
              aria-hidden
            >
              {channel.vip ? <Lock className="size-4" /> : channel.name.slice(0, 1)}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span id={`ch-${channel.id}`} className="truncate text-sm font-semibold">
                {channel.name}
              </span>
              <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Users className="size-3" aria-hidden />
                  {channel.subscribers.toLocaleString('ru-RU')}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="size-3" aria-hidden />
                  {channel.schedule}
                </span>
              </span>
            </div>
            <Switch checked={channel.autoPost} onChange={() => onToggle(channel.id)} labelledBy={`ch-${channel.id}`} />
          </li>
        ))}
      </ul>
    </Panel>
  )
}
