import type { Project } from './montage'

type Draft = { p: Project; media: Record<string, Blob>; ratio: string; size: number }
async function access(key: number|string, value?: Draft | null) {
  const request = indexedDB.open('smm-video', 1)
  request.onupgradeneeded = () => request.result.createObjectStore('drafts')
  const db = await new Promise<IDBDatabase>((ok, fail) => {
    request.onsuccess = () => ok(request.result)
    request.onerror = () => fail(request.error)
  })
  try {
    return await new Promise<Draft | undefined>((ok, fail) => {
      const tx = db.transaction('drafts', value === undefined ? 'readonly' : 'readwrite')
      const store = tx.objectStore('drafts')
      const read = value === undefined ? store.get(key) : undefined
      if (value === null) store.delete(key)
      else if (value) store.put(value, key)
      tx.oncomplete = () => ok(read?.result)
      tx.onabort = () => fail(tx.error)
    })
  } finally {
    db.close()
  }
}
export async function saveProject(key: number|string, p: Project, ratio: string, size: number) {
  const media: Record<string, Blob> = {}
  for (const url of new Set([p.music, ...p.clips.map((c) => c.url)])) {
    if (url) media[url] = await (await fetch(url)).blob()
  }
  await access(key, { p, ratio, size, media })
}
export async function openProject(key: number|string, url: (file: Blob) => string) {
  const draft = await access(key)
  if (!draft) return
  const links = new Map(Object.entries(draft.media).map(([k, v]) => [k, url(v)]))
  const { p, ratio, size } = draft
  return {
    ratio,
    size,
    p: { ...p, music: links.get(p.music) || '', clips: p.clips.map((c) => ({ ...c, url: links.get(c.url)! })) },
  }
}
export function removeProject(key: number|string) {
  return access(key, null)
}
