'use client'

import { ChevronsUpDown } from 'lucide-react'
import { useSmm } from '@/lib/smm-store'

export function BrandSwitcher() {
  const { brand, brandIndex, brands, switchBrand } = useSmm()
  return (
    <label className="relative flex min-h-[64px] min-w-0 max-w-xs items-center gap-2 rounded-2xl hover:bg-muted focus-within:ring-2 focus-within:ring-ring">
      <span className="hidden size-12 shrink-0 sm:grid place-items-center rounded-2xl bg-accent font-bold text-accent-foreground">
        {brand.name.trim()[0]?.toUpperCase() || 'S'}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-lg font-semibold">{brand.name || 'Brend'}</span>
        <span className="block truncate text-lg text-muted-foreground">{brand.audience || 'Auditoriya belgilanmagan'}</span>
      </span>
      <ChevronsUpDown className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      <select aria-label="Brendni almashtirish" value={brandIndex} onChange={(e) => switchBrand(Number(e.target.value))}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0">
        {brands.map((b, i) => <option key={i} value={i}>{b.name || 'Brend'} · {b.audience}</option>)}
      </select>
    </label>
  )
}
