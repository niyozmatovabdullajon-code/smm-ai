'use client'

import { GrowthPanel } from './growth-panel'
import { SellerPanel } from '../seller-panel'
import { useCallback, useEffect, useRef, useState } from 'react'
import { telegramPanel, type Dashboard } from '@/app/telegram-actions'
import { useSmm } from '@/lib/smm-store'
import { ToolHeader } from '../ui'
import { ChannelList } from './channel-list'
import { PaidChannel } from './paid-channel'
import { PostScheduler } from './post-scheduler'

export type Controls = { busy: boolean; submit: (form: FormData) => Promise<boolean> }
export type Channel = Dashboard['channels'][number]

export function TgAdmin() {
  const { brandIndex, notify, syncTelegram } = useSmm()
  const [data, setData] = useState<Dashboard>()
  const [selected, select] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const locked = useRef(false)
  const mounted = useRef(false)
  const channel = data?.channels.find((c) => c.id === selected) ?? data?.channels[0]
  const load = useCallback(
    async (form?: FormData) => {
      if (locked.current) return false
      locked.current = true
      setBusy(true)
      try {
        const result = await telegramPanel(brandIndex, form)
        if (!mounted.current) return false
        if (!result.data) {
          setError(result.error || 'Natija olinmadi.')
          if (form && result.error) notify(result.error)
          return false
        }
        setError('')
        setData(result.data)
        syncTelegram(result.data.balance, result.data.channels.length > 0)
        if (result.notice) notify(result.notice)
        return true
      } catch {
        setError('Aloqa uzildi. Qayta yuborishdan oldin navbatni yangilang.')
        return false
      } finally {
        locked.current = false
        setBusy(false)
      }
    },
    [brandIndex, notify, syncTelegram],
  )
  useEffect(() => {
    mounted.current = true
    void load()
    const timer = setInterval(() => {
      if (!document.hidden) void load()
    }, 30000)
    return () => {
      mounted.current = false
      clearInterval(timer)
    }
  }, [load])
  const submit = (form: FormData) => {
    if (channel) form.set('channel', channel.id)
    return load(form)
  }
  return (
    <div className="space-y-5">
      <ToolHeader title="Telegram studiyasi" subtitle="Bot javoblari, kanal postlari va obunalar" />
      {error && (
        <p role="alert" className="rounded-xl border p-3 text-sm text-destructive">
          {error}
        </p>
      )}

      <ChannelList
        busy={busy}
        submit={submit}
        channels={data?.channels ?? []}
        selected={channel?.id}
        select={select}
      />
      {channel && <GrowthPanel key={'growth-'+channel.id} channel={channel.id} refresh={() => void load()} />}
      <SellerPanel platform="telegram" channel={channel?.id} />
      <button className="text-sm font-semibold text-primary" disabled={busy} onClick={() => load()}>
        {busy ? 'Kuting…' : 'Holatni yangilash'}
      </button>
      {channel && data && (
        <div key={channel.id} className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-start">
          <PostScheduler busy={busy} submit={submit} jobs={data.jobs.filter((j) => j.channel === channel.id)} />
          <PaidChannel
            busy={busy}
            submit={submit}
            channel={channel}
            passes={data.passes.filter((p) => p.channel === channel.id)}
          />
        </div>
      )}
    </div>
  )
}
