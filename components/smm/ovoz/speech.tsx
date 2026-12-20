'use client'

import { useEffect, useRef, useState } from 'react'
import { synthesize } from '@/app/speech'
import { useSmm } from '@/lib/smm-store'

export function Speech({ text }: { text: string }) {
  const { notify } = useSmm()
  const [busy, setBusy] = useState(false)
  const [url, setUrl] = useState('')
  const [speaking, setSpeaking] = useState(false)
  const version = useRef(0)
  useEffect(() => {
    window.speechSynthesis?.getVoices()
    setUrl('')
    setBusy(false)
    setSpeaking(false)
    return () => {
      version.current++
      window.speechSynthesis?.cancel()
    }
  }, [text])
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url)
    },
    [url],
  )
  async function listen() {
    if (speaking) {
      window.speechSynthesis.cancel()
      setSpeaking(false)
      return
    }
    const current = version.current
    setBusy(true)
    const audio = await synthesize(text).catch(() => null)
    if (version.current !== current) return
    setBusy(false)
    if (audio) {
      setUrl(URL.createObjectURL(new Blob([audio], { type: 'audio/mpeg' })))
      return
    }
    const synth = window.speechSynthesis
    const voice = synth?.getVoices().find((v) => /^uz([-_]|$)/i.test(v.lang))
    if (!voice) return notify('Diktor xizmati yoki qurilmada o‘zbekcha ovoz mavjud emas.')
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = voice.lang
    utterance.voice = voice
    utterance.onend = utterance.onerror = () => setSpeaking(false)
    setSpeaking(true)
    synth.speak(utterance)
    notify('Brauzer ovozi faqat tinglash uchun. MP3 uchun server ovozi kerak.')
  }
  return url ? (
    <div className="grid min-w-0 gap-2">
      <audio controls src={url} className="w-full" />
      <a download="smmchi.mp3" className="text-sm font-semibold text-primary" href={url}>
        MP3 yuklab olish
      </a>
    </div>
  ) : (
    <button
      type="button"
      disabled={busy || !text.trim() || text.length > 4096}
      className="rounded-xl border p-3 text-sm font-semibold text-primary disabled:opacity-50"
      onClick={listen}
    >
      {busy ? 'Ovoz tayyorlanmoqda…' : speaking ? 'To‘xtatish' : 'O‘zbekcha diktor · tinglash'}
    </button>
  )
}
