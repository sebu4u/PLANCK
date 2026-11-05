"use client"

import { useEffect, useMemo, useState } from "react"
import type { CSSProperties } from "react"
import { useFormStatus } from "react-dom"
import { ArrowRight, Loader2, Plus, X } from "lucide-react"
import { createAssignmentAction } from "@/app/classrooms/actions"
import {
  useClassroomAssignmentDraft,
  type AssignmentDraftValues,
} from "@/components/classrooms/classroom-assignment-draft-context"
import { AssignmentDraftFields } from "@/components/classrooms/assignment-draft-fields"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { MOBILE_BOTTOM_NAV_FAB_OFFSET_CLASS } from "@/lib/mobile-app-nav"
import { supabase } from "@/lib/supabaseClient"
import { classroomHasProblemCatalog } from "@/lib/classrooms/constants"
import { getInvataSubjectForChapter } from "@/lib/invata-config"
import { getPublicLearningPathHubChapters, type LearningPathHubChapter } from "@/lib/supabase-learning-paths"

interface ClassroomAssignmentFabProps {
  classroomId: string
  subject?: string | null
}

const INVATA_SUBJECT_LABEL = {
  fizica: "Fizică",
  mate: "Matematică",
  info: "Informatică",
} as const

function chapterOptionLabel(chapter: LearningPathHubChapter): string {
  const subject = getInvataSubjectForChapter(chapter)
  const prefix = subject ? INVATA_SUBJECT_LABEL[subject] : "Traseu"
  return `${prefix} · ${chapter.title}`
}

const emptyDraft: AssignmentDraftValues = {
  title: "",
  description: "",
  deadline: "",
  kind: "homework",
  status: "published",
  latePolicy: "accept",
  windowStart: "",
  windowEnd: "",
  timeLimitMinutes: "",
  shuffleOptions: false,
}

function ChapterSubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={disabled || pending}
      className={cn(
        "dashboard-start-glow inline-flex w-full items-center justify-center rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#7c3aed] px-4 py-3 text-sm font-semibold text-white shadow-[0_4px_0_#5b21b6]",
        (disabled || pending) && "cursor-not-allowed opacity-60",
      )}
    >
      <span className="relative z-[1] inline-flex items-center justify-center gap-2">
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
        {pending ? "Se postează…" : "Postează tema"}
      </span>
    </button>
  )
}

export function ClassroomAssignmentFab({ classroomId, subject = null }: ClassroomAssignmentFabProps) {
  const [open, setOpen] = useState(false)
  const { draft, isPickingForClassroom, startPicking } = useClassroomAssignmentDraft()
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [deadline, setDeadline] = useState("")
  const [kind, setKind] = useState<AssignmentDraftValues["kind"]>("homework")
  const [status, setStatus] = useState<AssignmentDraftValues["status"]>("published")
  const [latePolicy, setLatePolicy] = useState<AssignmentDraftValues["latePolicy"]>("accept")
  const [windowStart, setWindowStart] = useState("")
  const [windowEnd, setWindowEnd] = useState("")
  const [timeLimitMinutes, setTimeLimitMinutes] = useState("")
  const [shuffleOptions, setShuffleOptions] = useState(false)
  const [source, setSource] = useState<"probleme" | "capitol">("probleme")
  const [chapters, setChapters] = useState<LearningPathHubChapter[]>([])
  const [chaptersLoaded, setChaptersLoaded] = useState(false)
  const [chapterId, setChapterId] = useState("")

  const isPicking = isPickingForClassroom(classroomId)
  const canPickProblems = classroomHasProblemCatalog(subject)

  useEffect(() => {
    if (!canPickProblems) setSource("capitol")
  }, [canPickProblems])

  const currentDraft = useMemo(
    () => (isPicking ? draft : emptyDraft),
    [draft, isPicking],
  )

  useEffect(() => {
    if (!open) return
    setTitle(currentDraft.title)
    setDescription(currentDraft.description)
    setDeadline(currentDraft.deadline)
    setKind(currentDraft.kind)
    setStatus(currentDraft.status)
    setLatePolicy(currentDraft.latePolicy)
    setWindowStart(currentDraft.windowStart)
    setWindowEnd(currentDraft.windowEnd)
    setTimeLimitMinutes(currentDraft.timeLimitMinutes)
    setShuffleOptions(currentDraft.shuffleOptions)
  }, [currentDraft, open])

  useEffect(() => {
    if (!open || source !== "capitol" || chaptersLoaded) return
    let cancelled = false
    void getPublicLearningPathHubChapters(supabase).then((rows) => {
      if (cancelled) return
      const preferred = subject === "matematica" ? "mate" : subject === "informatica" ? "info" : subject === "fizica" ? "fizica" : null
      const visible = rows.filter((chapter) => chapter.slug && chapter.generation_status !== "creating" && chapter.generation_status !== "failed")
      visible.sort((left, right) => {
        const leftRank = preferred && getInvataSubjectForChapter(left) === preferred ? 0 : 1
        const rightRank = preferred && getInvataSubjectForChapter(right) === preferred ? 0 : 1
        if (leftRank !== rightRank) return leftRank - rightRank
        return left.title.localeCompare(right.title, "ro")
      })
      setChapters(visible)
      setChaptersLoaded(true)
    })
    return () => {
      cancelled = true
    }
  }, [chaptersLoaded, open, source, subject])

  const canContinue = title.trim().length > 0 && (source !== "capitol" || chapterId.length > 0)
  const chapterSource = kind === "homework" && source === "capitol"

  const handleContinue = () => {
    if (!canContinue) return
    startPicking({
      classroomId,
      draft: {
        title: title.trim(),
        description: description.trim(),
        deadline,
        kind,
        status,
        latePolicy,
        windowStart,
        windowEnd,
        timeLimitMinutes,
        shuffleOptions,
      },
    })
    setOpen(false)
  }

  if (isPicking) {
    return null
  }

  return (
    <>
      <button
        type="button"
        aria-label="Creează temă"
        onClick={() => setOpen(true)}
        className={cn(
          "pointer-events-auto fixed bottom-6 right-6 z-[200] flex h-14 w-14 items-center justify-center rounded-full bg-[#1a73e8] text-white shadow-lg",
          MOBILE_BOTTOM_NAV_FAB_OFFSET_CLASS,
          "transition-transform hover:scale-105 hover:bg-[#1557b0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1a73e8]"
        )}
      >
        <Plus className="h-7 w-7 stroke-[2.5]" aria-hidden />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          hideClose
          overlayClassName="z-[300] bg-black/35 backdrop-blur-[2px]"
          className={cn(
            "fixed left-1/2 top-1/2 z-[300] flex h-[min(82vh,54rem)] w-[min(94vw,56rem)] max-w-4xl -translate-x-1/2 -translate-y-1/2 flex-col gap-0 overflow-hidden rounded-[28px] border border-[#dbe5f0] bg-white p-0 shadow-[0_28px_90px_rgba(15,23,42,0.24)]"
          )}
        >
          <div className="relative flex shrink-0 items-start gap-3 border-b border-[#e8eaed] bg-[linear-gradient(180deg,#ffffff_0%,#f8fbff_100%)] px-4 py-3 pr-14 md:px-5 md:py-4 md:pr-14">
            <div className="min-w-0 space-y-1">
              <DialogTitle className="text-left text-lg font-semibold text-[#111827]">Temă nouă</DialogTitle>
              <p className="hidden text-sm text-[#5f6368] md:block">
                Poți da exerciții din catalogul materiei sau un capitol din traseele de fizică, matematică și informatică.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute right-3 top-3 rounded-full p-2 text-[#5f6368] transition-colors hover:bg-[#eef1f6] hover:text-[#111827] focus-visible:outline focus-visible:ring-2 focus-visible:ring-[#1a73e8]/35 md:right-4 md:top-3.5"
              aria-label="Închide"
            >
              <X className="h-5 w-5" strokeWidth={2} aria-hidden />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto bg-white p-4 md:p-6">
            <div className="space-y-5">
              <div className="space-y-2">
                <label htmlFor="assignment-title" className="text-sm font-medium text-[#111827]">
                  Titlu
                </label>
                <Input
                  id="assignment-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Tema 1 - Cinematică"
                  maxLength={200}
                  required
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="assignment-description" className="text-sm font-medium text-[#111827]">
                  Descriere
                </label>
                <Textarea
                  id="assignment-description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Ce ar trebui să urmărească elevii la tema aceasta?"
                  rows={4}
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="assignment-deadline" className="text-sm font-medium text-[#111827]">
                  Termen limită
                </label>
                <Input
                  id="assignment-deadline"
                  value={deadline}
                  onChange={(event) => setDeadline(event.target.value)}
                  name="deadline"
                  type="datetime-local"
                />
              </div>

              {kind === "homework" && classroomHasProblemCatalog(subject) ? (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-[#111827]">Conținut</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setSource("probleme")}
                      className={cn(
                        "rounded-xl border px-3 py-2 text-sm font-medium",
                        source === "probleme"
                          ? "border-[#1a73e8] bg-[#e8f0fe] text-[#174ea6]"
                          : "border-[#e5e7eb] text-[#374151]",
                      )}
                    >
                      Exerciții din catalog
                    </button>
                    <button
                      type="button"
                      onClick={() => setSource("capitol")}
                      className={cn(
                        "rounded-xl border px-3 py-2 text-sm font-medium",
                        source === "capitol"
                          ? "border-[#1a73e8] bg-[#e8f0fe] text-[#174ea6]"
                          : "border-[#e5e7eb] text-[#374151]",
                      )}
                    >
                      Capitol din traseu
                    </button>
                  </div>
                </div>
              ) : null}

              {chapterSource ? (
                <div className="space-y-2">
                  <label htmlFor="assignment-chapter" className="text-sm font-medium text-[#111827]">
                    Capitol
                  </label>
                  <select
                    id="assignment-chapter"
                    value={chapterId}
                    onChange={(event) => setChapterId(event.target.value)}
                    className="h-10 w-full rounded-md border border-[#d1d5db] bg-white px-3 text-sm"
                  >
                    <option value="">{chaptersLoaded ? "Alege un capitol" : "Se încarcă traseele…"}</option>
                    {chapters.map((chapter) => (
                      <option key={chapter.id} value={chapter.id}>
                        {chapterOptionLabel(chapter)}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-[#6b7280]">
                    Elevul parcurge capitolul întreg în traseu. Capitolul dat la temă se deschide fără cheie.
                  </p>
                </div>
              ) : null}

              <AssignmentDraftFields
                kind={kind}
                status={status}
                latePolicy={latePolicy}
                windowStart={windowStart}
                windowEnd={windowEnd}
                timeLimitMinutes={timeLimitMinutes}
                shuffleOptions={shuffleOptions}
                onKind={setKind}
                onStatus={setStatus}
                onLatePolicy={setLatePolicy}
                onWindowStart={setWindowStart}
                onWindowEnd={setWindowEnd}
                onTimeLimit={setTimeLimitMinutes}
                onShuffle={setShuffleOptions}
              />

              <div className="border-t border-[#e8eaed] pt-4">
                {chapterSource ? (
                  <form action={createAssignmentAction}>
                    <input type="hidden" name="classroom_id" value={classroomId} />
                    <input type="hidden" name="title" value={title.trim()} />
                    <input type="hidden" name="description" value={description.trim()} />
                    <input type="hidden" name="deadline" value={deadline} />
                    <input type="hidden" name="kind" value={kind} />
                    <input type="hidden" name="status" value={status} />
                    <input type="hidden" name="late_policy" value={latePolicy} />
                    <input type="hidden" name="learning_path_chapter_id" value={chapterId} />
                    <ChapterSubmitButton disabled={!canContinue} />
                  </form>
                ) : null}
                {chapterSource ? null : (
                <button
                  type="button"
                  onClick={handleContinue}
                  disabled={!canContinue}
                  className={cn(
                    "dashboard-start-glow inline-flex w-full items-center justify-center rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#7c3aed] px-4 py-3 text-sm font-semibold text-white shadow-[0_4px_0_#5b21b6] transition-[transform,box-shadow,opacity] hover:translate-y-1 hover:shadow-[0_1px_0_#5b21b6]",
                    !canContinue && "cursor-not-allowed opacity-60 hover:translate-y-0 hover:shadow-[0_4px_0_#5b21b6]",
                  )}
                  style={{ "--start-glow-tint": "rgba(221, 211, 255, 0.84)" } as CSSProperties}
                >
                  <span className="relative z-[1] inline-flex items-center justify-center gap-2">
                    Alege exercițiile
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </span>
                </button>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
