import type { Result } from '@/app/ai-actions'

export type AiTask = 'post' | 'trend' | 'quiz'

type Handlers = {
  setPending: (task: AiTask | null) => void
  charge: () => void
  notify: (message: string) => void
}

// One request per store at a time, even if the user navigates or double-clicks.
export function createAiRunner({ setPending, charge, notify }: Handlers) {
  let busy = false

  return async function run<T>(
    limits: number,
    task: AiTask,
    request: () => Promise<Result<T>>,
    apply: (data: T) => void,
    signal?: AbortSignal,
  ) {
    if (busy || signal?.aborted) return
    if (limits < 1) return notify('Bu seans uchun AI limiti tugadi.')
    busy = true
    setPending(task)
    try {
      const result = await request()
      if (signal?.aborted) return
      if (!result.ok) return notify(result.error)
      apply(result.data)
      charge()
    } catch {
      if (!signal?.aborted) notify('Natija olinmadi. Limit sarflanmadi. Qayta urinib ko‘ring.')
    } finally {
      setPending(null)
      busy = false
    }
  }
}
