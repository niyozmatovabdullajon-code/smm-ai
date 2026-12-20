'use client'

import { useRef, useState, type ComponentProps } from 'react'
import { changeTone, cyrillic, shorten } from '@/lib/quick-edit'
import { useSmm } from '@/lib/smm-store'

type Props = Omit<ComponentProps<'textarea'>, 'value' | 'onChange'> & {
  value: string
  onValue: (next: string) => void
}

const actions = [
  ['Qisqartirish', shorten],
  ['Ohangni o‘zgartirish', changeTone],
  ['Kirillga o‘tkazish', cyrillic],
] as const

export function QuickEditor({ value, onValue, ...props }: Props) {
  const { notify } = useSmm()
  const input = useRef<HTMLTextAreaElement>(null)
  const [stack, setHistory] = useState<{ before: string; after: string }[]>([])
  // New AI results and voice input invalidate the previous edit history.
  const history = stack[stack.length - 1]?.after === value ? stack : []
  const button = 'min-h-11 rounded-lg border bg-muted px-2 text-xs font-semibold hover:bg-accent disabled:opacity-50'

  function apply(transform: (text: string) => string) {
    const el = input.current!
    const selected = el.selectionStart !== el.selectionEnd
    const start = selected ? el.selectionStart : 0
    const end = selected ? el.selectionEnd : value.length
    const part = value.slice(start, end)
    const changed = part.replace(/^(\s*)([\s\S]*?)(\s*)$/, (_, left, body, right) =>
      body ? left + transform(body) + right : part)
    const next = value.slice(0, start) + changed + value.slice(end)
    if (next === value) return notify('Matn o‘zgarmadi')
    if (props.maxLength && next.length > props.maxLength) return notify('Matn juda uzun')
    setHistory([...history.slice(-19), { before: value, after: next }])
    onValue(next)
    requestAnimationFrame(() => input.current?.setSelectionRange(start, start + changed.length))
  }

  return (
    <>
      <textarea {...props} ref={input} value={value} onChange={(event) => {
        setHistory([])
        onValue(event.target.value)
      }} />
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4" role="group" aria-label="Tezkor tahrir">
        {actions.map(([label, transform]) => (
          <button key={label} type="button" disabled={!value.trim()} className={button}
            onMouseDown={(event) => event.preventDefault()} onClick={() => apply(transform)}>{label}</button>
        ))}
        <button type="button" className={button + ' text-primary'} disabled={!history.length}
          onClick={() => {
            onValue(history[history.length - 1].before)
            setHistory(history.slice(0, -1))
          }}>↶ Qaytarish</button>
      </div>
    </>
  )
}
