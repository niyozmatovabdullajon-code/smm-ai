'use client'

import { useSmm } from '@/lib/smm-store'
import { ToolHeader } from '../ui'
import { AutoReply } from './auto-reply'
import { LeadsCrm } from './leads-crm'

export function InstaCrm() {
  const { limits } = useSmm()

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-5 lg:max-w-none">
      <ToolHeader title="Insta Sotuvchi & CRM" subtitle="Reels izohlariga javob, Directda suhbat va mijoz raqamlarini yig‘ish" limits={limits} />
      <div className="grid gap-5 lg:grid-cols-[2fr_3fr] lg:items-start">
        <AutoReply />
        <LeadsCrm />
      </div>
    </div>
  )
}
