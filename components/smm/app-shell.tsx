'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { SideNav } from './side-nav'
import { useSmm } from '@/lib/smm-store'
import { AppHeader } from './app-header'
import { BottomNav } from './bottom-nav'
import { Dashboard } from './dashboard'
import { PricingView } from './pricing-view'
import { ProjectsView } from './projects-view'
import { ProfileView } from './profile-view'
import { ServiceDetail } from './service-detail'
import { OvozStudio } from './ovoz/ovoz-studio'
import { TgAdmin } from './tg/tg-admin'

const loading = () => (
  <p role="status" className="py-12 text-center text-muted-foreground">
    Yuklanmoqda…
  </p>
)
const VideoStudio = dynamic(() => import('./studio/video-studio').then((m) => m.VideoStudio), { loading })
const InstaCrm = dynamic(() => import('./insta/insta-crm').then((m) => m.InstaCrm), { loading })
const AdminGate = dynamic(() => import('./admin-gate').then((m) => m.AdminGate), { loading })

function PricingPanel() {
  const [adminOpen, setAdminOpen] = useState(false)
  return (
    <>
      <PricingView onAdmin={() => setAdminOpen(true)} />
      {adminOpen && <AdminGate onClose={() => setAdminOpen(false)} />}
    </>
  )
}

export function AppShell() {
  const { view, toast, brandIndex, account } = useSmm()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [view, brandIndex])

  return (
    <div className="min-h-dvh bg-background md:grid md:grid-cols-[240px_minmax(0,1fr)]">
      <SideNav />
      <div className="min-w-0">
        <AppHeader />
        <main key={brandIndex} className="mx-auto max-w-6xl px-4 pt-6 pb-28 md:px-7 md:py-9 lg:px-12">
          {view === 'home' && <Dashboard />}
          {view === 'projects' && <ProjectsView />}
          {view === 'pricing' && <PricingPanel />}
          {view === 'profile' &&
            (account === undefined ? <p role="status">Profil yuklanmoqda…</p> : <ProfileView />)}
          {view === 'video' && (account === undefined ? <p role="status">Brend yuklanmoqda…</p> : <VideoStudio />)}
          {view === 'ovoz' && <OvozStudio />}
          {view === 'tg' && <TgAdmin />}
          {view === 'insta' && <InstaCrm />}
          {view === 'service' && <ServiceDetail />}
        </main>
        <BottomNav />
        {toast && (
          <div
            key={toast.id}
            role="status"
            className="animate-in fade-in slide-in-from-bottom-2 fixed inset-x-4 bottom-24 z-50 mx-auto max-w-sm rounded-xl bg-foreground px-4 py-3 text-center text-lg font-medium text-background shadow-lg"
          >
            {toast.message}
          </div>
        )}
      </div>
    </div>
  )
}
