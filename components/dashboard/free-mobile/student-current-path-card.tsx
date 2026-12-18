"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, ChevronRight, Loader2 } from "lucide-react"
import { FilledVerticalRoadmap, PlanStep, type MapStep } from "@/components/diagnostic/diagnostic-roadmap-card"
import { LessonItemProgressBar } from "@/components/invata/lesson-item-progress-bar"
import { markLearningPathUnlocksChanged } from "@/lib/learning-path-key-events"
import { withDashboardItemReturn } from "@/lib/learning-path-item-return"
import {
  getLearningPathLessonHref,
  type LearningPathChapter,
  type LearningPathChapterDashboardSnapshot,
  type LearningPathLesson,
} from "@/lib/supabase-learning-paths"
import { DashboardDetailOverlay } from "./dashboard-detail-overlay"

export interface DashboardPath {
  chapter: LearningPathChapter
  lessons: Pick<LearningPathLesson, "id" | "slug" | "title" | "image_url">[]
  snapshot: LearningPathChapterDashboardSnapshot
  locked: boolean
}

class UnlockError extends Error {}

export function pathErrorMessage(cause: unknown) {
  return cause instanceof UnlockError ? cause.message : "Conexiunea a eșuat. Încearcă din nou."
}

export async function dashboardPathHref({ chapter, snapshot, locked }: Omit<DashboardPath, "lessons">) {
  let href = snapshot.resumeHref
  if (locked) {
    const response = await fetch("/api/learning-path/unlock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chapterId: chapter.id, includeStart: true }),
    })
    if (!response.ok) {
      throw new UnlockError(response.status === 403
        ? "Nu ai chei libere. Finalizează un traseu pentru a primi o cheie."
        : "Nu am putut debloca traseul.")
    }
    const data = await response.json()
    markLearningPathUnlocksChanged()
    if (!snapshot.hasStarted && data.firstItemHref) href = data.firstItemHref
  }
  return withDashboardItemReturn(href)
}

export function StudentCurrentPathCard({
  path,
  mobile = false,
  spareKeys,
}: {
  path: DashboardPath | null
  mobile?: boolean
  spareKeys?: number | null
}) {
  const [detailOpen, setDetailOpen] = useState(false)
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const shell = "flex min-h-0 flex-col rounded-3xl border-2 border-[#e5e5e5] bg-white p-4 shadow-[0_8px_20px_rgba(0,0,0,0.02)]"

  if (!path || !path.lessons.length) {
    return <a className={shell + " font-bold text-violet-700"} href="/invata?tab=trasee">Alege un traseu →</a>
  }

  const { chapter, lessons, snapshot, locked } = path
  const { currentLessonId, finished, hasStarted, currentLessonProgress: progress } = snapshot
  const index = Math.max(0, lessons.findIndex((lesson) => lesson.id === currentLessonId))
  const fraction = progress.total ? progress.completed / progress.total : 0
  const percent = finished ? 100 : Math.floor(100 * (index + fraction) / lessons.length)

  async function resume() {
    setBusy(true)
    setError("")
    try {
      router.push(await dashboardPathHref({ chapter, snapshot, locked }))
    } catch (cause) {
      setBusy(false)
      setError(pathErrorMessage(cause))
    }
  }

  const action = (
    <div className="mt-2">
      {progress.total > 0 && !finished && (
        <LessonItemProgressBar completed={progress.completed} total={progress.total} className="mb-2" />
      )}
      <button
        type="button"
        disabled={busy}
        onClick={resume}
        className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border-[3px] border-b-[5px] border-[#c68a00] border-b-[#9a6800] bg-[#ffe579] px-1 text-sm font-bold text-[#3d2800] transition hover:bg-white active:translate-y-0.5 disabled:opacity-70"
      >
        {locked ? "Deblochează" : finished ? "Recapitulează" : hasStarted ? "Continuă" : "Începe"}
        {busy ? <Loader2 className="size-4 animate-spin" /> : <ArrowRight className="size-4" />}
      </button>
      {error && <p role="alert" className="mt-2 text-xs font-semibold">{error}</p>}
    </div>
  )
  const nodes: MapStep[] = lessons.map((lesson, i) => ({
    id: lesson.id,
    title: lesson.title,
    kind: "chapter",
    imageUrl: lesson.image_url || chapter.icon_url,
    status: i === index ? "current" : i < index ? "done" : "upcoming",
    locked: i > index,
    href: i < index && !locked ? withDashboardItemReturn(getLearningPathLessonHref(chapter, lesson)) : "",
    caption: i === index && finished ? "Finalizat" : i === index && progress.total
      ? `${progress.completed}/${progress.total} pași · Nivel ${snapshot.currentLevel}`
      : `Lecția ${i + 1}`,
    action: i === index ? action : null,
  }))

  const map = <FilledVerticalRoadmap nodes={nodes} current={null} currentIndex={index} />
  return (
    <section className={shell + (mobile ? "" : " h-full overflow-hidden")}>
      <div className="flex shrink-0 items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#74798b]">
          {finished ? "Traseu finalizat" : hasStarted ? "Traseul tău" : "Traseu recomandat"}
        </p>
        <span className="text-sm font-bold">{percent}%</span>
      </div>
      <h2 className="mt-1 shrink-0 text-lg font-bold leading-tight text-[#111]">{chapter.title}</h2>
      <div className="mt-2 h-2 shrink-0 overflow-hidden rounded-full bg-[#eee]">
        <div className="h-full rounded-full bg-emerald-500" style={{ width: percent + "%" }} />
      </div>
      <div className="mt-2 flex shrink-0 flex-wrap items-center justify-between gap-1 text-xs font-semibold text-[#666]">
        <span>{finished ? lessons.length : index}/{lessons.length} lecții finalizate</span>
        {typeof spareKeys === "number" && <span>{spareKeys === 1 ? "1 cheie liberă" : `${spareKeys} chei libere`}</span>}
      </div>
      {mobile ? (
        <>
          <div className="mt-4"><PlanStep node={nodes[index]} index={index} current={null} isLeft /></div>
          <button type="button" onClick={() => setDetailOpen(true)} className="mt-2 flex min-h-11 items-center justify-center gap-1 text-sm font-bold text-violet-700">
            Vezi tot traseul <ChevronRight className="size-4" />
          </button>
          <DashboardDetailOverlay open={detailOpen} onClose={() => setDetailOpen(false)} title={chapter.title}>
            <div className="flex h-[54dvh] flex-col">{map}</div>
          </DashboardDetailOverlay>
        </>
      ) : map}
      <a href="/invata?tab=trasee" className="shrink-0 py-2 text-center text-sm font-semibold text-[#666] hover:underline">Toate traseele</a>
    </section>
  )
}
