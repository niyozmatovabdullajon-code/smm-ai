import type { ServiceId } from './smm-data'

export const statusLabels = {
  ready: 'Tayyor',
  trial: 'Sinov',
  disconnected: 'Ulanmagan',
} as const

export type Capability = ServiceId | 'export' | 'payment' | 'referral' | 'admin'

export const serviceStatus = {
  ovoz: 'ready',
  video: 'trial',
  tg: 'disconnected',
  insta: 'disconnected',
  export: 'disconnected',
  payment: 'disconnected',
  referral: 'disconnected',
  admin: 'trial',
} as const satisfies Record<Capability, keyof typeof statusLabels>

export function statusLabel(service: Capability, connected = false) {
  if (service === 'tg' && connected) return statusLabels.ready
  return statusLabels[serviceStatus[service]]
}
