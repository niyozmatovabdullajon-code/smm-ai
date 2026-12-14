'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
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
  name: string
  logoUrl?: string
  watermark: string
  phone: string
  introName?: string
  outroName?: string
  priceList: string
}

export type AdminUser = { user: string; plan: string; limits: number }

export type Project = {
  id: string
  title: string
  type: string
  createdAt: number
}

export type View = 'home' | 'projects' | 'pricing' | 'profile' | 'video' | 'ovoz' | 'tg' | 'insta' | 'service'

type Toast = { id: number; message: string }

type Store = {
  view: View
  setView: (view: View) => void
  activeService: string | null
  openService: (id: string) => void
  limits: number
  planId: PlanId
  consumeLimit: () => boolean
  addBonus: (amount: number) => void
  receipts: Receipt[]
  submitReceipt: (receipt: Omit<Receipt, 'id' | 'createdAt' | 'status' | 'user'>) => void
  reviewReceipt: (id: string, status: 'approved' | 'rejected') => void
  cleanupOldReceipts: (scope: 'mine' | 'all') => number
  oldReceiptImages: (scope: 'mine' | 'all') => number
  brand: Brand
  updateBrand: (brand: Brand) => void
  adminUsers: AdminUser[]
  adjustUserLimit: (user: string, delta: number) => void
  projects: Project[]
  addProject: (project: Omit<Project, 'id' | 'createdAt'>) => void
  dark: boolean
  toggleDark: () => void
  toast: Toast | null
  notify: (message: string) => void
  pricingIntent: PlanId | null
  setPricingIntent: (id: PlanId | null) => void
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
  const [planId, setPlanId] = useState<PlanId>('start')
  const [receipts, setReceipts] = useState<Receipt[]>(seedReceipts)
  const [projects, setProjects] = useState<Project[]>([])
  const [dark, setDark] = useState(false)
  const [toast, setToast] = useState<Toast | null>(null)
  const [pricingIntent, setPricingIntent] = useState<PlanId | null>(null)
  const [brand, setBrand] = useState<Brand>({
    name: 'Ilm Nuri o‘quv markazi',
    watermark: '@ilmnuri_uz',
    phone: '+998 90 123 45 67',
    priceList: 'Ingliz tili (3 oy) — 450 000 so‘m\nIELTS intensiv — 790 000 so‘m\nBolalar guruhi — 350 000 so‘m',
  })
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

  const consumeLimit = useCallback(() => {
    if (limits <= 0) return false
    setLimits((value) => value - 1)
    return true
  }, [limits])

  const addBonus = useCallback((amount: number) => setLimits((value) => value + amount), [])

  const submitReceipt: Store['submitReceipt'] = useCallback((receipt) => {
    setReceipts((list) => [
      { ...receipt, id: crypto.randomUUID(), createdAt: Date.now(), status: 'pending', user: '@siz' },
      ...list,
    ])
  }, [])

  const reviewReceipt: Store['reviewReceipt'] = useCallback((id, status) => {
    setReceipts((list) =>
      list.map((receipt) => {
        if (receipt.id !== id || receipt.status !== 'pending') return receipt
        if (status === 'approved' && receipt.user === '@siz') {
          const plan = PLANS.find((p) => p.id === receipt.planId)
          if (plan) {
            setPlanId(plan.id)
            setLimits((value) => value + plan.limit)
          }
        }
        return { ...receipt, status }
      }),
    )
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

  const addProject: Store['addProject'] = useCallback((project) => {
    setProjects((list) => [{ ...project, id: crypto.randomUUID(), createdAt: Date.now() }, ...list])
  }, [])

  const value = useMemo<Store>(
    () => ({
      view,
      setView,
      activeService,
      openService,
      limits,
      planId,
      consumeLimit,
      addBonus,
      receipts,
      submitReceipt,
      reviewReceipt,
      cleanupOldReceipts,
      oldReceiptImages,
      brand,
      updateBrand: setBrand,
      adminUsers,
      adjustUserLimit,
      projects,
      addProject,
      dark,
      toggleDark: () => setDark((d) => !d),
      toast,
      notify,
      pricingIntent,
      setPricingIntent,
    }),
    [view, activeService, openService, limits, planId, consumeLimit, addBonus, receipts, submitReceipt, reviewReceipt, cleanupOldReceipts, oldReceiptImages, brand, adminUsers, adjustUserLimit, projects, addProject, dark, toast, notify, pricingIntent],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useSmm() {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useSmm must be used inside SmmStoreProvider')
  return store
}
