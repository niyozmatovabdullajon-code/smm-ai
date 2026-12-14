'use client'

import { useSmm } from '@/lib/smm-store'
import { AppHeader } from './app-header'
import { BottomNav } from './bottom-nav'
import { Dashboard } from './dashboard'
import { PricingView } from './pricing-view'
import { ProjectsView } from './projects-view'
import { ProfileView } from './profile-view'
import { ServiceDetail } from './service-detail'
import { VideoStudio } from './studio/video-studio'
import { OvozStudio } from './ovoz/ovoz-studio'
import { TgAdmin } from './tg/tg-admin'
import { InstaCrm } from './insta/insta-crm'

export function AppShell() {
  const { view, toast } = useSmm()

  return (
    <div className="min-h-dvh bg-background md:py-8">
      <div className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col bg-background md:min-h-[calc(100dvh-4rem)] md:max-w-3xl md:rounded-3xl md:border md:shadow-sm lg:max-w-5xl">
        <AppHeader />
        <main className="flex-1 px-4 pb-28 pt-4 md:px-8">
          {view === 'home' && <Dashboard />}
          {view === 'projects' && <ProjectsView />}
          {view === 'pricing' && <PricingView />}
          {view === 'profile' && <ProfileView />}
          {view === 'video' && <VideoStudio />}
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
            className="animate-in fade-in slide-in-from-bottom-2 fixed inset-x-4 bottom-24 z-50 mx-auto max-w-sm rounded-xl bg-foreground px-4 py-3 text-center text-sm font-medium text-background shadow-lg"
          >
            {toast.message}
          </div>
        )}
      </div>
    </div>
  )
}
