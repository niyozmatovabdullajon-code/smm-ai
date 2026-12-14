'use client'

import { Clapperboard, FolderOpen } from 'lucide-react'
import { useSmm } from '@/lib/smm-store'

export function ProjectsView() {
  const { projects, openService } = useSmm()

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">Loyihalar</h1>
        <p className="text-sm text-muted-foreground">Eksport qilingan videolar va postlar</p>
      </div>
      {projects.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card p-10 text-center">
          <FolderOpen className="size-8 text-muted-foreground" aria-hidden />
          <p className="text-sm text-muted-foreground">Loyihalar ro‘yxati bo‘sh</p>
          <button
            type="button"
            onClick={() => openService('video')}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            Yangi video yaratish
          </button>
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {projects.map((project) => (
            <li key={project.id} className="flex items-center gap-3 rounded-xl border bg-card p-4">
              <span className="flex size-11 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <Clapperboard className="size-5" aria-hidden />
              </span>
              <div className="flex flex-1 flex-col">
                <span className="text-sm font-semibold">{project.title}</span>
                <span className="text-xs text-muted-foreground">
                  {project.type} · {new Date(project.createdAt).toLocaleString('uz-UZ', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
