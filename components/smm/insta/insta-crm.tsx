'use client'

import { statusLabel } from '@/lib/service-status'
import { useSmm } from '@/lib/smm-store'
import { ToolHeader } from '../ui'
import { AutoReply } from './auto-reply'
import { LeadsCrm } from './leads-crm'

export function InstaCrm() {
  const { limits } = useSmm()

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-5 lg:max-w-none">
      <ToolHeader
        title="Insta Sotuvchi & CRM"
        subtitle={`${statusLabel('insta')} · Mijozlar namunaviy. Javoblar yuborilmaydi. O‘zgarishlar bo‘limdan chiqquncha saqlanadi.`}
        limits={limits}
      />
      <div className="grid gap-5 lg:grid-cols-[2fr_3fr] lg:items-start">
        <AutoReply />
        <LeadsCrm />
      </div>
    </div>
  )
}
