'use client'

import { useState, useTransition } from 'react'
import { Loader2, Sparkles } from 'lucide-react'
import { POST_VOICE_STYLES, type PostVoiceId } from '@/lib/smm-data'
import { useSmm } from '@/lib/smm-store'
import { generateContent, type GeneratedContent } from '@/app/ai-actions'
import { Panel, Segmented, ToolHeader, inputClass } from '../ui'
import { OutputTabs } from './output-tabs'
import { TrendGenerator } from './trend-generator'
import { VoiceRecorder } from './voice-recorder'

export function OvozStudio() {
  const { limits, brand, consumeLimit, addBonus, addProject, notify, setView } = useSmm()
  const [voice, setVoice] = useState<PostVoiceId>('tabiiy')
  const [transcript, setTranscript] = useState('')
  const [content, setContent] = useState<GeneratedContent | null>(null)
  const [pending, startTransition] = useTransition()

  const generate = () => {
    if (transcript.trim().length < 10) return notify('Avval ovoz yozing yoki matn kiriting')
    if (!consumeLimit()) {
      notify('Limit tugadi · hisobni to‘ldiring')
      return setView('pricing')
    }
    startTransition(async () => {
      const result = await generateContent({ transcript, voice, brand })
      if (result.ok) {
        setContent(result.data)
        addProject({ title: result.data.reels.hook.slice(0, 48), type: 'Ovozdan Post' })
      } else {
        addBonus(1)
        notify(result.error)
      }
    })
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-5">
      <ToolHeader title="Ovozdan Post & Kontent Studiyasi" subtitle="Gapiring — AI Telegram, Reels va sotuv postini birdan yozadi" limits={limits} />

      <VoiceRecorder
        onTranscript={(text) => {
          setTranscript((prev) => (prev ? `${prev}\n${text}` : text))
          notify('Ovoz matnga o‘girildi')
        }}
        onError={notify}
      />

      <Panel title="Ovoz uslubi">
        <Segmented options={POST_VOICE_STYLES} value={voice} onChange={setVoice} label="Ovoz uslubi" />
        <label htmlFor="transcript" className="text-xs font-semibold text-muted-foreground">
          Matn (tahrirlash mumkin)
        </label>
        <textarea
          id="transcript"
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          rows={4}
          maxLength={4000}
          placeholder="Masalan: Ertadan boshlab yangi ingliz tili guruhimiz ochiladi, birinchi dars bepul…"
          className={inputClass + ' resize-y leading-relaxed'}
        />
        <button
          type="button"
          onClick={generate}
          disabled={pending}
          className="flex items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Sparkles className="size-4" aria-hidden />}
          {pending ? 'AI yozmoqda…' : '3-in-1 kontent yaratish · 1 limit'}
        </button>
      </Panel>

      {content && (
        <OutputTabs
          content={content}
          onChange={setContent}
          onSend={() => notify('@ilmnuri_uz kanaliga yuborildi')}
          onCopied={(ok) => notify(ok ? 'Nusxalandi' : 'Nusxalab bo‘lmadi')}
        />
      )}

      <TrendGenerator />
    </div>
  )
}
