'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { wallet } from '@/app/telegram-actions'
import type { Result } from '@/app/ai-actions'
import { createAiRunner, type AiTask } from './limited-ai'
import { editDraft, emptyDraft, type DraftEdit, type PostDraft } from './post-drafts'
import { type PlanId } from './smm-data'

import { cabinet } from '@/app/cabinet-actions'
import type { Brand } from './brand'
export type { Brand } from './brand'
type Account = Omit<Awaited<ReturnType<typeof cabinet>>, 'brands'>
export type View = 'home' | 'projects' | 'pricing' | 'profile' | 'video' | 'ovoz' | 'tg' | 'insta' | 'service'

type Toast = { id: number; message: string }

type PlanItem = { id: string; title: string; done: boolean; date: string }
type Workspace = { brand: Brand; drafts: PostDraft[]; draftId: string; tasks: PlanItem[] }

type Store = {
  account: Account | null | undefined
  bindPhone: (suffix: string) => void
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
  runAi: <T>(
    task: AiTask,
    request: () => Promise<Result<T>>,
    apply: (data: T) => void,
    signal?: AbortSignal,
  ) => Promise<void>
  brand: Brand
  updateBrand: (brand: Brand) => void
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

const isEvening = () => {
  const hour = new Date().getHours()
  return hour >= 19 || hour < 6
}

export function SmmStoreProvider({ children }: { children: React.ReactNode }) {
  const [account, setAccount] = useState<Account | null>()
  const [view, setView] = useState<View>('home')
  const [activeService, setActiveService] = useState<string | null>(null)
  const [limits, setLimits] = useState(3)
  const [planId, setPlanId] = useState<PlanId>('start')
  const [pendingTask, setPendingTask] = useState<AiTask | null>(null)
  const [dark, setDark] = useState(false)
  const [toast, setToast] = useState<Toast | null>(null)
  const [brandIndex, switchBrand] = useState(0)
  const [connected, setConnected] = useState<number | null>(null)
  const syncTelegram = useCallback(
    (balance: number, active: boolean) => {
      setLimits(balance)
      setConnected(active ? brandIndex : null)
    },
    [brandIndex],
  )
  useEffect(() => {
    let live = true
    const refresh = async () => {
      const state = await wallet(brandIndex).catch(() => null)
      if (live && state) {
        syncTelegram(state.balance, state.connected)
        setPlanId(state.plan)
      }
    }
    if (account === undefined || view === 'tg') return
    void refresh()
    const timer = setInterval(() => {
      if (!document.hidden) void refresh()
    }, 60000)
    return () => {
      live = false
      clearInterval(timer)
    }
  }, [brandIndex, syncTelegram, view, account])
  const [workspaces, setWorkspaces] = useState<Workspace[]>(() =>
    [
      {
        audience: 'Abituriyentlar va talabalar',
        name: 'Ilm Nuri o‘quv markazi',
        watermark: '@ilmnuri_uz',
        phone: '+998 90 123 45 67',
        priceList:
          'Ingliz tili (3 oy) — 450 000 so‘m\nIELTS intensiv — 790 000 so‘m\nBolalar guruhi — 350 000 so‘m',
      },
      {
        name: 'Naqsh dizayn',
        audience: 'Uyini bezatayotgan oilalar',
        watermark: '@naqsh',
        phone: '',
        priceList: '',
      },
    ].map((brand) => ({ brand, draftId: 'first', drafts: [], tasks: [] })),
  )
  useEffect(() => {
    let live = true
    cabinet()
      .then(({ brands, ...status }) => {
        if (!live) return
        setWorkspaces((items) =>
          items.map((w, i) => ({ ...w, brand: brands.find((b) => b.slot === i)?.profile ?? w.brand })),
        )
        setAccount(status)
      })
      .catch(() => {
        if (live) setAccount(null)
      })
    return () => {
      live = false
    }
  }, [])
  const { brand, drafts, draftId, tasks } = workspaces[brandIndex]
  // Capture the originating workspace so late AI responses stay with the right brand.
  const updateWorkspace = useCallback(
    (edit: (w: Workspace) => Workspace) => {
      setWorkspaces((list) => list.map((w, i) => (i === brandIndex ? edit(w) : w)))
    },
    [brandIndex],
  )
  const draft = useMemo(() => drafts.find((item) => item.id === draftId) ?? emptyDraft(draftId), [drafts, draftId])
  const projects = useMemo(() => drafts.filter((item) => item.transcript.trim() || item.content), [drafts])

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

  const [run] = useState(() =>
    createAiRunner({
      setPending: setPendingTask,
      charge: () => setLimits((value) => Math.max(0, value - 1)),
      notify,
    }),
  )
  const runAi: Store['runAi'] = useCallback(
    (task, request, apply, signal) => run(limits, task, request, apply, signal),
    [limits, run],
  )

  const updateDraft = useCallback(
    (edit: DraftEdit) => {
      updateWorkspace((w) => ({ ...w, drafts: editDraft(w.drafts, draftId, edit) }))
    },
    [draftId, updateWorkspace],
  )

  const openDraft = useCallback(
    (id?: string) => {
      const nextId = id ?? crypto.randomUUID()
      updateWorkspace((w) => ({ ...w, draftId: nextId }))
      openService('ovoz')
    },
    [openService, updateWorkspace],
  )

  const value = useMemo<Store>(
    () => ({
      account,
      bindPhone: (suffix) => setAccount((a) => (a ? { ...a, suffix } : a)),
      view,
      setView,
      activeService,
      openService,
      limits,
      planId,
      pendingTask,
      runAi,
      brand,
      telegramConnected: connected === brandIndex,
      syncTelegram,
      brands: workspaces.map((w) => w.brand),
      brandIndex,
      switchBrand,
      tasks,
      updateTasks: (edit) => updateWorkspace((w) => ({ ...w, tasks: edit(w.tasks) })),
      updateBrand: (brand) => updateWorkspace((w) => ({ ...w, brand })),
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
      account,
      connected,
      syncTelegram,
      workspaces,
      brandIndex,
      tasks,
      updateWorkspace,
      view,
      activeService,
      openService,
      limits,
      planId,
      pendingTask,
      runAi,
      brand,
      projects,
      draft,
      updateDraft,
      openDraft,
      dark,
      toast,
      notify,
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
