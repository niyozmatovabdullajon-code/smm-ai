'use client'
import { useRef, useState, useEffect } from 'react'
import { Film, ImagePlus, Save, Trash2, Type, ImageIcon, Check, Scan, Eye } from 'lucide-react'
import { useSmm, type Brand } from '@/lib/smm-store'
import { defaultMark, positions } from '@/lib/brand'
import { prepareStamp, drawStamp } from '@/lib/montage'
import { saveBrand } from '@/app/cabinet-actions'

const PHONE = /^\+998[\s-]?\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}$/
function Preview({ brand }: { brand: Brand }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let live = true
    const ctx = ref.current!.getContext('2d')!
    const gradient = ctx.createLinearGradient(0, 0, 0, 540)
    ;['#46379a', '#cb75bd', '#ffc795', '#6353a5', '#1b245d'].forEach((c, i) => gradient.addColorStop(i / 4, c))
    function landscape() {
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, 960, 540)
      ctx.fillStyle = '#fff3cb'
      ctx.beginPath()
      ctx.arc(625, 222, 72, 0, Math.PI * 2)
      ctx.fill()
      for (const [color, d] of [
        ['#9152a0', 'M0 242L143 187L225 236L314 200L516 295L644 254L717 280L900 182L960 210V325H0Z'],
        ['#5c4192', 'M0 199L118 243L188 232L327 296L409 315L670 315L878 251L960 259V334H0Z'],
        ['#342866', 'M0 285Q168 294 372 383L125 407L312 447L426 540H0Z'],
        ['#191b49', 'M960 302L817 338L713 421L557 464L388 540H960Z'],
      ]) {
        ctx.fillStyle = color
        ctx.fill(new Path2D(d))
      }
      ctx.fillStyle = '#ffe0bd85'
      for (let i = 0; i < 23; i++) ctx.fillRect(590 + Math.sin(i * 13) * 36, 340 + i * 5, 70 - i * 2, 2)
    }
    landscape()
    prepareStamp(brand)
      .then((s) => {
        if (live) drawStamp(ctx, s)
      })
      .catch(() => {
        if (live) landscape()
      })
    return () => {
      live = false
    }
  }, [brand])
  return (
    <canvas
      ref={ref}
      aria-label="Brendning videodagi jonli namunasi"
      width={960}
      height={540}
      className="w-full rounded-2xl"
    />
  )
}

async function logo(file: File) {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) throw Error()
  const img = await createImageBitmap(file)
  try {
    const k = Math.min(1, 640 / Math.max(img.width, img.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.width * k))
    canvas.height = Math.max(1, Math.round(img.height * k))
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/png')
  } finally {
    img.close()
  }
}
export function BrandProfile() {
  const { brand, brandIndex, updateBrand, notify } = useSmm()
  const [draft, setDraft] = useState<Brand>({ ...brand, mark: brand.mark ?? defaultMark })
  const [busy, lock] = useState(false),
    [message, report] = useState('')
  const logoRef = useRef<HTMLInputElement>(null)
  const mark = draft.mark!
  const set = (patch: Partial<Brand>) => {
    report('')
    setDraft((d) => ({ ...d, ...patch }))
  }
  const change = (patch: Partial<typeof mark>) => set({ mark: { ...mark, ...patch } })
  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    if (draft.phone.trim() && !PHONE.test(draft.phone.trim()))
      return notify('Telefon +998 XX XXX XX XX formatida bo‘lsin')
    const next = { ...draft, watermark: draft.watermark.trim() ? draft.watermark.trim().replace(/^@?/, '@') : '' }
    lock(true)
    try {
      await saveBrand(brandIndex, next)
      report('Brend va video sozlamalari hisobingizga saqlandi.')
    } catch {
      report('Faqat shu seansda saqlandi. Bazaga ulanishni tekshirib qayta saqlang.')
    } finally {
      updateBrand(next)
      setDraft(next)
      lock(false)
    }
  }
  function videoPicker(key: 'introName' | 'outroName', label: string) {
    return (
      <label className="cab-btn min-w-0 cursor-pointer focus-within:ring-2">
        <Film className="text-primary" />
        <span className="min-w-0 truncate">{draft[key] ?? label}</span>
        <input
          type="file"
          className="sr-only"
          accept="video/*"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) set({ [key]: file.name })
          }}
        />
      </label>
    )
  }
  return (
    <form onSubmit={save}>
      <fieldset className="grid min-w-0 gap-5" disabled={busy}>
        <div className="grid items-start gap-5 xl:grid-cols-[1fr_1.04fr]">
          <section className="cab-card space-y-5">
            <h2>Brend profili</h2>
            <label className="block">
              Biznes nomi
              <input
                id="b-name"
                value={draft.name}
                maxLength={120}
                onChange={(e) => set({ name: e.target.value })}
              />
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <button className="cab-btn flex-1" type="button" onClick={() => logoRef.current?.click()}>
                {draft.logoUrl ? (
                  <img className="size-11 object-contain" src={draft.logoUrl} alt="" />
                ) : (
                  <ImagePlus className="text-primary" />
                )}
                {draft.logoUrl ? 'Logoni almashtirish' : 'Logo yuklash'}
              </button>
              {draft.logoUrl && (
                <button
                  type="button"
                  className="cab-btn !min-w-16 text-destructive"
                  aria-label="Logoni o‘chirish"
                  onClick={() => set({ logoUrl: undefined })}
                >
                  <Trash2 />
                </button>
              )}
            </div>
            <input
              type="file"
              hidden
              ref={logoRef}
              accept="image/png,image/jpeg,image/webp"
              onChange={async (e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (!f) return
                lock(true)
                try {
                  set({ logoUrl: await logo(f), mark: { ...mark, logo: true } })
                } catch {
                  notify('PNG, JPG yoki WebP tanlang. Eng ko‘pi 2 MB.')
                } finally {
                  lock(false)
                }
              }}
            />
            <p className="text-muted-foreground">PNG, JPG yoki WebP · 2 MB gacha</p>
            <div className="space-y-3">
              <h3 className="text-xl font-bold">Videoda ko‘rsatish</h3>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={mark.text}
                  className="cab-btn flex-1"
                  onClick={() => change({ text: !mark.text })}
                >
                  <Type />
                  Nom
                </button>
                <button
                  type="button"
                  aria-pressed={mark.logo}
                  disabled={!draft.logoUrl}
                  className="cab-btn flex-1"
                  onClick={() => change({ logo: !mark.logo })}
                >
                  <ImageIcon />
                  Logo
                </button>
              </div>
            </div>
            <div className="space-y-3">
              <h3 className="text-xl font-bold">O‘lcham</h3>
              <div className="flex flex-wrap gap-2">
                {(['small', 'medium', 'large'] as const).map((size, i) => (
                  <button
                    className="cab-btn flex-1 !px-2"
                    type="button"
                    key={size}
                    aria-pressed={mark.size === size}
                    onClick={() => change({ size })}
                  >
                    {['Kichik', 'O‘rta', 'Katta'][i]}
                  </button>
                ))}
              </div>
            </div>
            <label className="flex items-center justify-between" htmlFor="mark-opacity">
              Shaffoflik <span>{mark.opacity}%</span>
            </label>
            <input
              id="mark-opacity"
              type="range"
              min={0}
              max={100}
              step={1}
              className="h-10 w-full accent-primary"
              value={mark.opacity}
              onChange={(e) => change({ opacity: +e.target.value })}
            />
            <div className="flex flex-wrap gap-2">
              {[25, 50, 75, 100].map((opacity) => (
                <button
                  type="button"
                  key={opacity}
                  className="cab-btn flex-1 !px-2"
                  aria-pressed={mark.opacity === opacity}
                  onClick={() => change({ opacity })}
                >
                  {opacity}%
                </button>
              ))}
            </div>
          </section>
          <section className="cab-card space-y-4 xl:sticky xl:top-28">
            <h2 className="flex items-center gap-3">
              <Eye className="text-primary" />
              Jonli namuna
            </h2>
            <Preview brand={draft} />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xl font-bold">Joylashuv</h3>
              <span className="font-semibold text-primary">{positions[mark.position]}</span>
            </div>
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="Videodagi joylashuv">
              {positions.map((label, i) => (
                <button
                  type="button"
                  className="cab-btn"
                  aria-label={label}
                  title={label}
                  aria-pressed={i === mark.position}
                  key={label}
                  onClick={() => change({ position: i })}
                >
                  {mark.position === i ? (
                    <Check strokeWidth={3} />
                  ) : (
                    <span className="size-3 rounded-full bg-muted-foreground" />
                  )}
                </button>
              ))}
            </div>
            <p className="flex items-start gap-3 text-muted-foreground">
              <Scan className="mt-1 shrink-0" />
              {mark.opacity && ((mark.text && draft.name.trim()) || (mark.logo && draft.logoUrl))
                ? 'Saqlangach, belgi muharrirda va tayyor videoda ko‘rinadi.'
                : 'Videoda belgi ko‘rinmaydi.'}
            </p>
          </section>
        </div>
        <details className="cab-card">
          <summary>Auditoriya, aloqa va narxlar</summary>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <label>
              Auditoriya
              <input
                id="b-audience"
                value={draft.audience}
                maxLength={120}
                onChange={(e) => set({ audience: e.target.value })}
              />
            </label>
            <label>
              Watermark @username
              <input
                id="b-wm"
                value={draft.watermark}
                maxLength={60}
                onChange={(e) => set({ watermark: e.target.value })}
              />
            </label>
            <label>
              Telefon
              <input
                type="tel"
                id="b-phone"
                value={draft.phone}
                maxLength={20}
                onChange={(e) => set({ phone: e.target.value })}
              />
            </label>
            <label>
              Narxlar ro‘yxati
              <textarea
                id="b-price"
                rows={4}
                maxLength={2000}
                value={draft.priceList}
                onChange={(e) => set({ priceList: e.target.value })}
              />
              <span className="font-normal">AI postlar va Direct javoblarida shu narxlarni ishlatadi.</span>
            </label>
          </div>
        </details>
        <details className="cab-card">
          <summary>Standart Intro / Outro video</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {videoPicker('introName', 'Intro yuklash')}
            {videoPicker('outroName', 'Outro yuklash')}
          </div>
        </details>
        <button className="cab-btn cab-main" type="submit">
          <Save />
          {busy ? 'Kuting…' : 'Brendni saqlash'}
        </button>
        {message && (
          <p role="status" className="text-center font-semibold">
            {message}
          </p>
        )}
      </fieldset>
    </form>
  )
}
