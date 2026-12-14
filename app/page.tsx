import { AppShell } from '@/components/smm/app-shell'
import { SmmStoreProvider } from '@/lib/smm-store'

export default function Page() {
  return (
    <SmmStoreProvider>
      <AppShell />
    </SmmStoreProvider>
  )
}
