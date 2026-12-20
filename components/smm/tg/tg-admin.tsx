'use client'

import { statusLabel } from '@/lib/service-status'
import { useState } from 'react'
import { useSmm } from '@/lib/smm-store'
import { ToolHeader } from '../ui'
import { ChannelList, type Channel } from './channel-list'
import { PaidChannel } from './paid-channel'
import { PostScheduler } from './post-scheduler'

const SEED: Channel[] = [
  { id: 'c1', name: 'Ilm Nuri | Ingliz tili', handle: '@ilmnuri_uz', subscribers: 12480, schedule: 'Har kuni 09:00, 18:00', autoPost: true },
  { id: 'c2', name: 'IELTS 7+ Klub', handle: '@ielts7_klub', subscribers: 3920, schedule: 'Du, Chor, Ju · 20:00', autoPost: true },
  { id: 'c3', name: 'Ilm Nuri VIP', handle: 'yopiq', subscribers: 214, schedule: 'Har kuni 07:30', autoPost: false, vip: true },
]

export function TgAdmin() {
  const { limits } = useSmm()
  const [channels, setChannels] = useState(SEED)

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-5 lg:max-w-none">
      <ToolHeader
        title="TG Avto-Admin & Testlar"
        subtitle={`${statusLabel('tg')} · Kanallar va navbat namunaviy. Postlar yuborilmaydi. Bo‘limdan chiqsangiz, navbat tozalanadi.`}
        limits={limits}
      />
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <div className="flex flex-col gap-5">
          <ChannelList channels={channels} onToggle={(id) => setChannels((list) => list.map((c) => (c.id === id ? { ...c, autoPost: !c.autoPost } : c)))} />
          <PaidChannel />
        </div>
        <PostScheduler channels={channels} />
      </div>
    </div>
  )
}
