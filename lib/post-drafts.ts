import type { GeneratedContent } from '@/app/ai-actions'
import type { PostVoiceId } from './smm-data'

export type PostDraft = {
  id: string
  transcript: string
  voice: PostVoiceId
  content: GeneratedContent | null
  tab: keyof GeneratedContent
}

export type DraftEdit = Partial<Omit<PostDraft, 'id'>> | ((draft: PostDraft) => Partial<Omit<PostDraft, 'id'>>)

export function emptyDraft(id: string): PostDraft {
  return { id, transcript: '', voice: 'tabiiy', content: null, tab: 'telegram' }
}

export function editDraft(drafts: PostDraft[], id: string, edit: DraftEdit): PostDraft[] {
  const current = drafts.find((item) => item.id === id) ?? emptyDraft(id)
  const next = { ...current, ...(typeof edit === 'function' ? edit(current) : edit) }
  return [next, ...drafts.filter((item) => item.id !== id)]
}

export function draftTitle(draft: PostDraft) {
  return (draft.content?.reels.hook.trim() || draft.transcript.trim() || 'Yangi post').slice(0, 60)
}
