'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { wallet } from '@/app/telegram-actions'
import type { Result } from '@/app/ai-actions'
import { createAiRunner, type AiTask } from './limited-ai'
import { editDraft, emptyDraft, type DraftEdit, type PostDraft } from './post-drafts'
import { PLANS, type PlanId } from './smm-data'

export type Receipt = {
  id: string
  user: string
  planId: PlanId
  method: 'Click' | 'Payme'
  amount: number
  createdAt: number
  status: 'pending' | 'approved' | 'rejected'
  imageUrl?: string
  imageDeleted?: boolean
}

export type Brand = {
  audience: string
  name: string
  logoUrl?: string
  watermark: string
  phone: string
  introName?: string
  outroName?: string
  priceList: string
}

export type AdminUser = { user: string; plan: string; limits: number }

export type View = 'home' | 'projects' | 'pricing' | 'profile' | 'video' | 'ovoz' | 'tg' | 'insta' | 'service'

type Toast = { id: number; message: string }

type PlanItem = { id: string; title: string; done: boolean; date: string }
type Workspace = { brand: Brand; drafts: PostDraft[]; draftId: string; tasks: PlanItem[] }

type Store = {
  telegramConnected: boolean
  syncTelegram: (balance: number, connected: boolean) => void
  brands: Brand[]
  brandIndex: number
  switchBrand: (index: number) => void
  tasks: PlanItem[]
  updateTasks: (edit: (tasks: PlanItem[]) => PlanItem[]) => void
  view: View
  setView: (view: View) => void
  activeService: string | null
  openService: (id: string) => void
  limits: number
  planId: PlanId
  pendingTask: AiTask | null
  runAi: <T>(task: AiTask, request: () => Promise<Result<T>>, apply: (data: T) => void, signal?: AbortSignal) => Promise<void>
  receipts: Receipt[]
  reviewReceipt: (id: string, status: 'approved' | 'rejected') => void
  cleanupOldReceipts: (scope: 'mine' | 'all') => number
  oldReceiptImages: (scope: 'mine' | 'all') => number
  brand: Brand
  updateBrand: (brand: Brand) => void
  adminUsers: AdminUser[]
  adjustUserLimit: (user: string, delta: number) => void
  projects: PostDraft[]
  draft: PostDraft
  updateDraft: (edit: DraftEdit) => void
  openDraft: (id?: string) => void
  dark: boolean
  toggleDark: () => void
  toast: Toast | null
  notify: (message: string) => void
}

const StoreContext = createContext<Store | null>(null)

const DAY = 24 * 60 * 60 * 1000

const seedReceipts = (): Receipt[] => {
  const now = Date.now()
  return [
    { id: 'r1', user: '@dilnoza_smm', planId: 'pro', method: 'Payme', amount: 149000, createdAt: now - 2 * 3600 * 1000, status: 'pending' },
    { id: 'r2', user: '@aziz_ustoz', planId: 'bloger', method: 'Click', amount: 79000, createdAt: now - DAY, status: 'pending' },
    { id: 'r3', user: '@nodir_shop', planId: 'vip', method: 'Click', amount: 299000, createdAt: now - 9 * DAY, status: 'approved', imageUrl: '/placeholder.svg' },
    { id: 'r4', user: '@kamola.uz', planId: 'bloger', method: 'Payme', amount: 79000, createdAt: now - 12 * DAY, status: 'rejected', imageUrl: '/placeholder.svg' },
    { id: 'r5', user: '@siz', planId: 'bloger', method: 'Click', amount: 79000, createdAt: now - 10 * DAY, status: 'approved', imageUrl: '/placeholder.svg' },
    { id: 'r6', user: '@siz', planId: 'bloger', method: 'Payme', amount: 79000, createdAt: now - 18 * DAY, status: 'approved', imageUrl: '/placeholder.svg' },
  ]
}

const isEvening = () => {
  const hour = new Date().getHours()
  return hour >= 19 || hour < 6
}

export function SmmStoreProvider({ children }: { children: React.ReactNode }) {
  const [view, setView] = useState<View>('home')
  const [activeService, setActiveService] = useState<string | null>(null)
  const [limits, setLimits] = useState(3)
  const planId: PlanId = 'start'
  const [pendingTask, setPendingTask] = useState<AiTask | null>(null)
  const [receipts, setReceipts] = useState<Receipt[]>(seedReceipts)
  const [dark, setDark] = useState(false)
  const [toast, setToast] = useState<Toast | null>(null)
  const [brandIndex, switchBrand] = useState(0)
  const [connected, setConnected] = useState<number | null>(null)
  const syncTelegram = useCallback((balance: number, active: boolean) => {
    setLimits(balance)
    setConnected(active ? brandIndex : null)
  }, [brandIndex])
  useEffect(() => {
    let live = true
    const refresh = async () => {
      const state = await wallet(brandIndex).catch(() => null)
      if (live && state) syncTelegram(state.balance, state.connected)
    }
    if (view === 'tg') return
    void refresh()
    const timer = setInterval(() => { if (!document.hidden) void refresh() }, 60000)
    return () => { live = false; clearInterval(timer) }
  }, [brandIndex, syncTelegram, view])
  const [workspaces, setWorkspaces] = useState<Workspace[]>(() => [
    {
      audience: 'Abituriyentlar va talabalar',
      name: 'Ilm Nuri o‘quv markazi',
      watermark: '@ilmnuri_uz',
      phone: '+998 90 123 45 67',
      priceList: 'Ingliz tili (3 oy) — 450 000 so‘m\nIELTS intensiv — 790 000 so‘m\nBolalar guruhi — 350 000 so‘m',
    },
    {
      name: 'Naqsh dizayn', audience: 'Uyini bezatayotgan oilalar',
      watermark: '@naqsh', phone: '', priceList: '',
    },
  ].map((brand) => ({ brand, draftId: 'first', drafts: [], tasks: [] })))
  const { brand, drafts, draftId, tasks } = workspaces[brandIndex]
  // Capture the originating workspace so late AI responses stay with the right brand.
  const updateWorkspace = useCallback((edit: (w: Workspace) => Workspace) => {
    setWorkspaces((list) => list.map((w, i) => i === brandIndex ? edit(w) : w))
  }, [brandIndex])
  const draft = useMemo(() => drafts.find((item) => item.id === draftId) ?? emptyDraft(draftId), [drafts, draftId])
  const projects = useMemo(() => drafts.filter((item) => item.transcript.trim() || item.content), [drafts])
  const [otherUsers, setOtherUsers] = useState<AdminUser[]>([
    { user: '@dilnoza_smm', plan: 'Start', limits: 2 },
    { user: '@aziz_ustoz', plan: 'Bloger / Ustoz', limits: 37 },
    { user: '@nodir_shop', plan: 'VIP Ekotizim', limits: 418 },
    { user: '@kamola.uz', plan: 'Start', limits: 0 },
  ])

  useEffect(() => {
    setDark(isEvening())
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 2800)
    return () => clearTimeout(timer)
  }, [toast])

  const notify = useCallback((message: string) => setToast({ id: Date.now(), message }), [])

  const openService = useCallback((id: string) => {
    setActiveService(id)
    setView(id === 'video' || id === 'ovoz' || id === 'tg' || id === 'insta' ? id : 'service')
  }, [])

  const [run] = useState(() => createAiRunner({
    setPending: setPendingTask,
    charge: () => setLimits((value) => Math.max(0, value - 1)),
    notify,
  }))
  const runAi: Store['runAi'] = useCallback(
    (task, request, apply, signal) => run(limits, task, request, apply, signal),
    [limits, run],
  )

  const reviewReceipt: Store['reviewReceipt'] = useCallback((id, status) => {
    setReceipts((list) => list.map((receipt) =>
      receipt.id === id && receipt.status === 'pending' ? { ...receipt, status } : receipt
    ))
  }, [])

  const isOldImage = useCallback(
    (r: Receipt, scope: 'mine' | 'all') =>
      r.imageUrl && !r.imageDeleted && r.status !== 'pending' && r.createdAt < Date.now() - 7 * DAY && (scope === 'all' || r.user === '@siz'),
    [],
  )

  const oldReceiptImages = useCallback((scope: 'mine' | 'all') => receipts.filter((r) => isOldImage(r, scope)).length, [receipts, isOldImage])

  const cleanupOldReceipts = useCallback(
    (scope: 'mine' | 'all') => {
      const removed = receipts.filter((r) => isOldImage(r, scope)).length
      setReceipts((list) => list.map((r) => (isOldImage(r, scope) ? { ...r, imageUrl: undefined, imageDeleted: true } : r)))
      return removed
    },
    [receipts, isOldImage],
  )

  const adjustUserLimit = useCallback((user: string, delta: number) => {
    if (user === '@siz') setLimits((value) => Math.max(0, value + delta))
    else setOtherUsers((list) => list.map((u) => (u.user === user ? { ...u, limits: Math.max(0, u.limits + delta) } : u)))
  }, [])

  const adminUsers = useMemo<AdminUser[]>(
    () => [{ user: '@siz', plan: PLANS.find((p) => p.id === planId)?.name ?? 'Start', limits }, ...otherUsers],
    [planId, limits, otherUsers],
  )

  // Keep the original ID in the callback so late AI results cannot overwrite a different post.
  const updateDraft = useCallback((edit: DraftEdit) => {
    updateWorkspace((w) => ({ ...w, drafts: editDraft(w.drafts, draftId, edit) }))
  }, [draftId, updateWorkspace])

  const openDraft = useCallback((id?: string) => {
    const nextId = id ?? crypto.randomUUID()
    updateWorkspace((w) => ({ ...w, draftId: nextId }))
    openService('ovoz')
  }, [openService, updateWorkspace])

  const value = useMemo<Store>(
    () => ({
      view,
      setView,
      activeService,
      openService,
      limits,
      planId,
      pendingTask,
      runAi,
      receipts,
      reviewReceipt,
      cleanupOldReceipts,
      oldReceiptImages,
      brand,
      telegramConnected: connected === brandIndex,
      syncTelegram,
      brands: workspaces.map((w) => w.brand),
      brandIndex,
      switchBrand,
      tasks,
      updateTasks: (edit) => updateWorkspace((w) => ({ ...w, tasks: edit(w.tasks) })),
      updateBrand: (brand) => updateWorkspace((w) => ({ ...w, brand })),
      adminUsers,
      adjustUserLimit,
      projects,
      draft,
      updateDraft,
      openDraft,
      dark,
      toggleDark: () => setDark((d) => !d),
      toast,
      notify,
    }),
    [
      connected, syncTelegram, workspaces, brandIndex, tasks, updateWorkspace, view, activeService, openService, limits, planId, pendingTask, runAi, receipts, reviewReceipt,
      cleanupOldReceipts, oldReceiptImages, brand, adminUsers, adjustUserLimit, projects, draft,
      updateDraft, openDraft, dark, toast, notify,
    ],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useSmm() {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useSmm must be used inside SmmStoreProvider')
  return store
}

// Trend and quiz results are local to their panels. Don't charge for a discarded result.
export function usePanelAi(task: 'trend' | 'quiz') {
  const { runAi, pendingTask } = useSmm()
  const active = useRef<AbortController | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    active.current = controller
    return () => controller.abort()
  }, [])

  return {
    pending: pendingTask === task,
    busy: pendingTask !== null,
    run: <T,>(request: () => Promise<Result<T>>, apply: (data: T) => void) =>
      runAi(task, request, apply, active.current?.signal),
  }
}
