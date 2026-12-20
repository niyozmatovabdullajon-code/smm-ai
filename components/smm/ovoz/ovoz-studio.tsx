'use client'
import { brandForCopy } from '@/lib/brand'

import { Speech } from './speech'
import { QuickEditor } from './quick-editor'

import { Loader2, Sparkles } from 'lucide-react'
import { POST_VOICE_STYLES } from '@/lib/smm-data'
import { useSmm } from '@/lib/smm-store'
import { generateContent } from '@/app/ai-actions'
import { Panel, Segmented, ToolHeader, inputClass } from '../ui'
import { OutputTabs } from './output-tabs'
import { TrendGenerator } from './trend-generator'
import { VoiceRecorder } from './voice-recorder'

export function OvozStudio() {
  const { brand, runAi, pendingTask, draft, updateDraft, openDraft, notify } = useSmm()
  const { voice, transcript, content, tab } = draft
  const pending = pendingTask === 'post'

  const generate = () => {
    if (transcript.trim().length < 10) return notify('Avval ovoz yozing yoki matn kiriting')
    return runAi('post', () => generateContent({ transcript, voice, brand: brandForCopy(brand) }), (data) => {
      updateDraft({ content: data, tab: 'telegram' })
    })
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <ToolHeader title="Post muharriri" subtitle="Matn kiriting yoki ovoz yozing. AI uch xil post tayyorlaydi." />

      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">Qoralama shu seansda Loyihalarda saqlanadi.</p>
        <button
          type="button"
          onClick={() => openDraft()}
          disabled={pending || (!transcript.trim() && !content)}
          className="shrink-0 rounded-lg border px-3 py-2 text-sm font-semibold disabled:opacity-50"
        >
          + Yangi post
        </button>
      </div>

      <Panel title="Ovoz uslubi">
        <Segmented options={POST_VOICE_STYLES} value={voice} onChange={(voice) => updateDraft({ voice })} label="Ovoz uslubi" />
        <label htmlFor="transcript" className="text-xs font-semibold text-muted-foreground">
          Matnni belgilang yoki butun postni tahrirlang
        </label>
        <QuickEditor
          key={draft.id}
          id="transcript"
          value={transcript}
          onValue={(text) => updateDraft({ transcript: text })}
          rows={4}
          maxLength={4000}
          placeholder="Masalan: Ertadan boshlab yangi ingliz tili guruhimiz ochiladi, birinchi dars bepul…"
          className={inputClass + ' resize-y leading-relaxed'}
        />
        <Speech text={transcript} />
        <button
          type="button"
          onClick={generate}
          disabled={pendingTask !== null}
          className="flex items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Sparkles className="size-4" aria-hidden />}
          {pending ? 'AI yozmoqda…' : '3-in-1 kontent yaratish · 1 limit'}
        </button>
      </Panel>

      {content && (
        <OutputTabs
          content={content}
          tab={tab}
          onTabChange={(next) => updateDraft({ tab: next })}
          onChange={(next) => updateDraft({ content: next })}
          onCopied={(ok) => notify(ok ? 'Nusxalandi' : 'Nusxalab bo‘lmadi')}
        />
      )}

      <VoiceRecorder
        key={draft.id}
        onTranscript={(text) => {
          updateDraft(({ transcript: prev }) => ({ transcript: prev ? `${prev}\n${text}` : text }))
          notify('Ovoz matnga o‘girildi')
        }}
        onError={notify}
      />

      <TrendGenerator />
    </div>
  )
}
