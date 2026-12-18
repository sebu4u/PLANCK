"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { BookOpen, ChevronDown, ChevronRight, Loader2, Plus } from "lucide-react"
import { Dialog, DialogTrigger, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Drawer } from "vaul"
import { supabase } from "@/lib/supabaseClient"
import { getLearningPathChapterDashboardSnapshot, getLearningPathLessonsByChapterId, type LearningPathChapter } from "@/lib/supabase-learning-paths"
import { withLessonIllustration } from "@/lib/learning-path-images"
import type { DashboardPath } from "./student-current-path-card"
import styles from "./mobile-dashboard.module.css"

interface Props {
  desktopTrigger?: React.ReactNode
  title: string
  avatar?: string | null
  userId: string
  chapters: LearningPathChapter[]
  onSelect: (path: DashboardPath) => void
  onTitleChange?: (entry: { userId: string; title: string }) => void
  paths: DashboardPath[]
}

export function MobilePathMenu({ desktopTrigger, title, avatar, userId, chapters, paths, onSelect, onTitleChange }: Props) {
  useEffect(() => { onTitleChange?.({ userId, title }) }, [onTitleChange, userId, title])
  const [open, setOpen] = useState(false)
  const request = useRef(0)
  const [pending, setPending] = useState<string>()
  const [error, setError] = useState(false)

  function changeOpen(next: boolean) {
    setOpen(next)
    request.current++
    setPending(undefined)
    setError(false)
  }

  async function selectPath(chapter: LearningPathChapter) {
    const id = ++request.current
    setPending(chapter.id)
    setError(false)
    try {
      let path = paths.find(entry => entry.chapter.id === chapter.id && entry.lessons.length)
      if (!path) {
        const lessons = await getLearningPathLessonsByChapterId(chapter.id)
        if (id !== request.current) return
        if (!lessons.length) throw new Error("Missing lessons")
        const snapshot = await getLearningPathChapterDashboardSnapshot(supabase, userId, chapter, lessons)
        if (id !== request.current) return
        path = {
          chapter, snapshot, locked: false,
          lessons: lessons.map(({ id, slug, title, image_url }) =>
            withLessonIllustration(chapter, { id, slug, title, image_url }),
          ),
        }
      }
      if (path.snapshot.resumeHref === "/invata") throw new Error("Missing lesson")
      onSelect(path)
      changeOpen(false)
    } catch {
      if (id === request.current) {
        setPending(undefined)
        setError(true)
      }
    }
  }

  const options = (
    <>
      <div className="min-h-0 overflow-y-auto overscroll-contain pb-1">
        {chapters.length ? <p className="mb-3 text-sm font-semibold">Studiezi acum</p> :
          <p className="text-center text-sm">Încă nu ai deblocat niciun traseu.</p>}
        <div className="grid gap-3">
          {chapters.map(chapter => {
            const current = chapter.title === title
            return (
              <button key={chapter.id} type="button" disabled={!!pending} onClick={() => selectPath(chapter)}
                aria-current={current || undefined}
                className={`flex items-center gap-3 rounded-2xl border border-b-[3px] p-3 text-left font-semibold active:translate-y-px ${current ? "border-violet-500 bg-violet-50" : "border-zinc-200 bg-white hover:bg-violet-50"}`}>
                {chapter.icon_url ? <img alt="" src={chapter.icon_url} className="size-12 shrink-0 object-contain mix-blend-multiply" /> : <BookOpen className="size-8 shrink-0 text-violet-600" />}
                <span className="min-w-0 flex-1 break-words">{chapter.title}</span>
                {pending === chapter.id ? <Loader2 className="size-5 animate-spin" /> : <ChevronRight className="size-5 shrink-0 text-zinc-500" />}
              </button>
            )
          })}
        </div>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">Nu am putut deschide traseul. Încearcă din nou.</p>}
      <Link href="/invata?tab=trasee" onClick={() => changeOpen(false)} className="mt-5 flex min-h-[3.25rem] shrink-0 items-center justify-center gap-2 rounded-2xl border-b-4 border-violet-800 bg-violet-600 py-3 font-bold text-white">
        <Plus size={20} /> Adaugă traseu
      </Link>
    </>
  )

  if (desktopTrigger) {
    return (
      <Dialog open={open} onOpenChange={changeOpen}>
        <DialogTrigger type="button">{desktopTrigger}</DialogTrigger>
        <DialogContent aria-describedby={undefined} overlayClassName="bg-black/40"
          className="flex max-h-[85dvh] max-w-md flex-col gap-0 bg-white text-zinc-900 sm:rounded-3xl">
          <DialogTitle className="mb-5 text-center">Traseele tale</DialogTitle>
          {options}
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Drawer.Root open={open} onOpenChange={changeOpen}>
      <Drawer.Trigger className={styles.title}>
        {avatar ? <img src={avatar} alt="" className="size-8 shrink-0 rounded-xl object-cover" /> : <BookOpen className="size-5 shrink-0 text-violet-600" />}
        <span className="truncate">{title}</span>
        <ChevronDown className="ml-auto size-4 shrink-0" />
      </Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Overlay className={styles.pathOverlay} />
        <Drawer.Content aria-describedby={undefined} className={styles.pathSheet}>
          <div className="mx-auto mt-3 h-1 w-12 shrink-0 rounded-full bg-zinc-400" />
          <Drawer.Title className="my-5 text-center text-lg font-bold">Traseele tale</Drawer.Title>
          {options}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}
