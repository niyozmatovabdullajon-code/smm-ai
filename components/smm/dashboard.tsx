'use client'

import Image from 'next/image'
import { ArrowUpRight, CalendarDays, FilePenLine, Plus, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { SERVICES } from '@/lib/smm-data'
import { statusLabel } from '@/lib/service-status'
import { useSmm } from '@/lib/smm-store'
import { DraftLink } from './projects-view'

const months = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr']

function today() {
  const [day, month, year] = new Date().toLocaleDateString('en-GB', { timeZone: 'Asia/Tashkent' }).split('/')
  return [Number(day), months[Number(month) - 1], year].join(' ')
}

function TodayPlan() {
  const { tasks, updateTasks } = useSmm()
  const [date, setDate] = useState('')
  const [title, setTitle] = useState('')
  useEffect(() => {
    setDate(today())
    const timer = setInterval(() => setDate(today()), 60000)
    return () => clearInterval(timer)
  }, [])
  const items = tasks.filter((task) => task.date === date)
  return (
    <section className="min-w-0 rounded-2xl border bg-card p-5 shadow-xs">
      <h2 className="flex items-center gap-2 font-bold"><CalendarDays size={18} />Bugungi reja</h2>
      <p className="mt-2 text-xs text-muted-foreground">{date} · {items.filter((t) => t.done).length}/{items.length} bajarildi</p>
      <ul>
        {items.map((item) => (
          <li className="flex items-center justify-between gap-1 text-sm" key={item.id}>
            <label className="flex min-h-11 min-w-0 items-center gap-2">
              <input type="checkbox" className="size-4 shrink-0 accent-primary" checked={item.done}
                onChange={() => updateTasks((list) => list.map((t) => t.id === item.id ? { ...t, done: !t.done } : t))} />
              <span className={item.done ? 'wrap-anywhere text-muted-foreground line-through' : 'wrap-anywhere'}>{item.title}</span>
            </label>
            <button className="grid size-11 shrink-0 place-items-center" aria-label={item.title + ' vazifasini o‘chirish'}
              onClick={() => updateTasks((list) => list.filter((t) => t.id !== item.id))}><X size={16} /></button>
          </li>
        ))}
      </ul>
      <form className="mt-4 flex items-center rounded-xl border border-input bg-background focus-within:ring-2 focus-within:ring-ring" onSubmit={(e) => {
        e.preventDefault()
        if (!title.trim()) return
        const task = { id: crypto.randomUUID(), title: title.trim(), done: false, date: today() }
        updateTasks((list) => [...list, task])
        setDate(task.date)
        setTitle('')
      }}>
        <input className="min-w-0 flex-1 px-3 text-base outline-none placeholder:text-muted-foreground md:text-sm" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Bugungi vazifa" placeholder="Vazifa qo‘shing" />
        <button className="grid size-11 place-items-center" aria-label="Vazifa qo‘shish"><Plus size={18} /></button>
      </form>
    </section>
  )
}

export function Dashboard() {
  const { telegramConnected, projects, openDraft, openService, setView } = useSmm()
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-1 text-sm font-semibold text-primary md:hidden">SMMchi</p>
          <h1 className="text-3xl font-bold tracking-tight">Kontent studiyasi</h1>
        </div>
        <button onClick={() => openDraft()} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-md shadow-primary/15 transition hover:brightness-110">
          <Plus size={19} aria-hidden /> Post yaratish
        </button>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
        <section className="min-w-0 rounded-2xl border bg-linear-to-br from-accent to-card p-5 shadow-xs">
          <h2 className="mb-4 flex items-center gap-2 font-bold"><FilePenLine size={18} />Qoralamani davom ettiring</h2>
          {projects.length ? <DraftLink draft={projects[0]} /> : (
            <p className="max-w-sm text-sm leading-6 text-muted-foreground">Hozircha qoralama yo‘q. Post yozishni boshlaganingizda u shu yerda ko‘rinadi.</p>
          )}
          {projects.length > 1 && <button onClick={() => setView('projects')} className="mt-2 text-sm font-semibold text-primary">Barcha qoralamalar →</button>}
        </section>
        <TodayPlan />
      </div>
      <section>
        <h2 className="mb-4 text-lg font-bold">Vositalar</h2>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {SERVICES.map((service) => (
            <button key={service.id} onClick={() => openService(service.id)}
              className="group flex min-w-0 flex-col items-start gap-3 rounded-2xl border bg-card p-4 text-left shadow-xs transition hover:border-primary hover:shadow-sm">
              <span className="flex w-full items-start justify-between">
                <Image src={service.icon} width={52} height={52} alt="" className="rounded-xl" />
                <ArrowUpRight className="text-muted-foreground group-hover:text-primary" size={17} />
              </span>
              <span className="text-sm font-semibold">{service.title}</span>
              <span className="mt-auto rounded-full bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">{service.id === 'insta' ? 'CRM' : statusLabel(service.id, telegramConnected)}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
