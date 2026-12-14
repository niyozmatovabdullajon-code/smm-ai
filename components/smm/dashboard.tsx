'use client'

import Image from 'next/image'
import { Clapperboard, Plus } from 'lucide-react'
import { PLANS, SERVICES } from '@/lib/smm-data'
import { useSmm } from '@/lib/smm-store'

export function Dashboard() {
  const { limits, planId, setView, openService, projects } = useSmm()
  const plan = PLANS.find((p) => p.id === planId)

  return (
    <div className="flex flex-col gap-8">
      <section
        aria-label="Balans"
        className="flex flex-col gap-4 rounded-2xl bg-primary p-5 text-primary-foreground shadow-lg shadow-primary/20 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex flex-col gap-2">
          <p className="font-heading text-2xl font-bold">AI Limit: {limits} ta</p>
          <span className="w-fit rounded-md bg-primary-foreground/15 px-2 py-0.5 text-xs font-medium">
            {plan?.name} tarif
            {planId === 'start' && ' · bepul bonus'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setView('pricing')}
          className="flex items-center justify-center gap-2 rounded-xl bg-cta px-5 py-3 text-sm font-semibold text-cta-foreground shadow-md transition-transform hover:scale-[1.02] active:scale-95"
        >
          <Plus className="size-4" aria-hidden />
          Hisobni to‘ldirish
        </button>
      </section>

      <section aria-labelledby="xizmatlar" className="flex flex-col gap-4">
        <h2 id="xizmatlar" className="text-xl font-bold">
          Xizmatlar
        </h2>
        <ul className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
          {SERVICES.map((service) => (
            <li key={service.id}>
              <button
                type="button"
                onClick={() => openService(service.id)}
                className="group relative flex h-full w-full flex-col gap-3 rounded-2xl border bg-card p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
              >
                {service.badge && (
                  <span className="absolute right-3 top-3 rounded-md bg-cta px-2 py-0.5 text-[10px] font-bold tracking-wide text-cta-foreground">
                    {service.badge}
                  </span>
                )}
                <Image
                  src={service.icon || '/placeholder.svg'}
                  alt=""
                  width={72}
                  height={72}
                  className="size-16 rounded-xl object-contain mix-blend-multiply transition-transform group-hover:scale-105 dark:mix-blend-normal md:size-18"
                />
                <div className="flex flex-col gap-1">
                  <h3 className="text-base font-bold leading-tight">{service.title}</h3>
                  <p className="text-pretty text-xs leading-relaxed text-muted-foreground">{service.description}</p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="oxirgi" className="flex flex-col gap-4">
        <h2 id="oxirgi" className="text-xl font-bold">
          Oxirgi loyihalar
        </h2>
        {projects.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card p-6 text-center">
            <Clapperboard className="size-6 text-muted-foreground" aria-hidden />
            <p className="text-sm text-muted-foreground">Hali loyiha yo‘q. Birinchi videongizni yarating.</p>
            <button
              type="button"
              onClick={() => openService('video')}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground"
            >
              AI Video Studiyani ochish
            </button>
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {projects.slice(0, 3).map((project) => (
              <li key={project.id} className="flex items-center gap-3 rounded-xl border bg-card p-3">
                <span className="flex size-10 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                  <Clapperboard className="size-5" aria-hidden />
                </span>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold">{project.title}</span>
                  <span className="text-xs text-muted-foreground">{project.type}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
