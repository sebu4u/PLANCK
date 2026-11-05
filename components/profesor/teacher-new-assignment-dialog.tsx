"use client"

import { useEffect, useState, type CSSProperties } from "react"
import { useFormStatus } from "react-dom"
import { useRouter } from "next/navigation"
import { ArrowRight, Loader2, X } from "lucide-react"
import { createAssignmentAction } from "@/app/classrooms/actions"
import { AssignmentDraftFields } from "@/components/classrooms/assignment-draft-fields"
import { useClassroomAssignmentDraft, type AssignmentDraftValues } from "@/components/classrooms/classroom-assignment-draft-context"
import { classroomHasProblemCatalog } from "@/lib/classrooms/constants"
import { getInvataSubjectForChapter } from "@/lib/invata-config"
import { supabase } from "@/lib/supabaseClient"
import { getPublicLearningPathHubChapters, type LearningPathHubChapter } from "@/lib/supabase-learning-paths"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import type { ClassroomSummary } from "@/lib/classrooms/types"

interface TeacherNewAssignmentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  classrooms: ClassroomSummary[]
}

const INVATA_SUBJECT_LABEL = {
  fizica: "Fizică",
  mate: "Matematică",
  info: "Informatică",
} as const

function ChapterSubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={disabled || pending}
      className="inline-flex w-full items-center justify-center rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#7c3aed] px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
    >
      <span className="inline-flex items-center gap-2">
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
        {pending ? "Se postează…" : "Postează tema"}
      </span>
    </button>
  )
}

export function TeacherNewAssignmentDialog({
  open,
  onOpenChange,
  classrooms,
}: TeacherNewAssignmentDialogProps) {
  const router = useRouter()
  const { startPicking } = useClassroomAssignmentDraft()
  const [classroomId, setClassroomId] = useState("")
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

  useEffect(() => {
    if (!open) return
    setClassroomId(classrooms[0]?.id ?? "")
    setTitle("")
    setDescription("")
    setDeadline("")
    setKind("homework")
    setStatus("published")
    setLatePolicy("accept")
    setWindowStart("")
    setWindowEnd("")
    setTimeLimitMinutes("")
    setShuffleOptions(false)
    setSource("probleme")
    setChapterId("")
  }, [classrooms, open])

  const selectedClassroom = classrooms.find((classroom) => classroom.id === classroomId) ?? null
  const canPickProblems = classroomHasProblemCatalog(selectedClassroom?.subject)
  const chapterSource = kind === "homework" && (source === "capitol" || !canPickProblems)

  useEffect(() => {
    if (!canPickProblems) setSource("capitol")
  }, [canPickProblems])

  useEffect(() => {
    if (!open || !chapterSource || chaptersLoaded) return
    let cancelled = false
    void getPublicLearningPathHubChapters(supabase).then((rows) => {
      if (cancelled) return
      const preferred = selectedClassroom?.subject === "matematica"
        ? "mate"
        : selectedClassroom?.subject === "informatica"
          ? "info"
          : selectedClassroom?.subject === "fizica"
            ? "fizica"
            : null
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
  }, [chapterSource, chaptersLoaded, open, selectedClassroom?.subject])

  const canContinue = title.trim().length > 0 && classroomId.length > 0 && (!chapterSource || chapterId.length > 0)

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
    onOpenChange(false)
    router.push(`/classrooms/${classroomId}`)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        overlayClassName="z-[300] bg-black/35 backdrop-blur-[2px]"
        className={cn(
          "fixed left-1/2 top-1/2 z-[300] flex h-[min(82vh,54rem)] w-[min(94vw,56rem)] max-w-4xl -translate-x-1/2 -translate-y-1/2 flex-col gap-0 overflow-hidden rounded-[28px] border border-[#dbe5f0] bg-white p-0 shadow-[0_28px_90px_rgba(15,23,42,0.24)]",
        )}
      >
        <div className="relative flex shrink-0 items-start gap-3 border-b border-[#e8eaed] bg-[linear-gradient(180deg,#ffffff_0%,#f8fbff_100%)] px-4 py-3 pr-14 md:px-5 md:py-4 md:pr-14">
          <div className="min-w-0 space-y-1">
            <DialogTitle className="text-left text-lg font-semibold text-[#111827]">Temă nouă</DialogTitle>
            <p className="hidden text-sm text-[#5f6368] md:block">
              Alege clasa, apoi exerciții din catalogul materiei sau un capitol din trasee.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="absolute right-3 top-3 rounded-full p-2 text-[#5f6368] transition-colors hover:bg-[#eef1f6] hover:text-[#111827] focus-visible:outline focus-visible:ring-2 focus-visible:ring-[#1a73e8]/35 md:right-4 md:top-3.5"
            aria-label="Închide"
          >
            <X className="h-5 w-5" strokeWidth={2} aria-hidden />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto bg-white p-4 md:p-6">
          <div className="space-y-5">
            <div className="space-y-2">
              <label htmlFor="teacher-assignment-classroom" className="text-sm font-medium text-[#111827]">
                Clasă
              </label>
              <Select value={classroomId} onValueChange={setClassroomId}>
                <SelectTrigger id="teacher-assignment-classroom">
                  <SelectValue placeholder="Selectează clasa" />
                </SelectTrigger>
                <SelectContent>
                  {classrooms.map((classroom) => (
                    <SelectItem key={classroom.id} value={classroom.id}>
                      {classroom.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label htmlFor="teacher-assignment-title" className="text-sm font-medium text-[#111827]">
                Titlu
              </label>
              <Input
                id="teacher-assignment-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Tema 1"
                maxLength={200}
                required
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="teacher-assignment-description" className="text-sm font-medium text-[#111827]">
                Descriere
              </label>
              <Textarea
                id="teacher-assignment-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Ce ar trebui să urmărească elevii la tema aceasta?"
                rows={4}
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="teacher-assignment-deadline" className="text-sm font-medium text-[#111827]">
                Termen limită
              </label>
              <Input
                id="teacher-assignment-deadline"
                value={deadline}
                onChange={(event) => setDeadline(event.target.value)}
                name="deadline"
                type="datetime-local"
              />
            </div>

            {kind === "homework" && canPickProblems ? (
              <div className="space-y-2">
                <label className="text-sm font-medium text-[#111827]">Conținut</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSource("probleme")}
                    className={cn(
                      "rounded-xl border px-3 py-2 text-sm font-medium",
                      source === "probleme" ? "border-[#1a73e8] bg-[#e8f0fe] text-[#174ea6]" : "border-[#e5e7eb] text-[#374151]",
                    )}
                  >
                    Exerciții din catalog
                  </button>
                  <button
                    type="button"
                    onClick={() => setSource("capitol")}
                    className={cn(
                      "rounded-xl border px-3 py-2 text-sm font-medium",
                      source === "capitol" ? "border-[#1a73e8] bg-[#e8f0fe] text-[#174ea6]" : "border-[#e5e7eb] text-[#374151]",
                    )}
                  >
                    Capitol din traseu
                  </button>
                </div>
              </div>
            ) : null}

            {chapterSource ? (
              <div className="space-y-2">
                <label htmlFor="teacher-assignment-chapter" className="text-sm font-medium text-[#111827]">
                  Capitol
                </label>
                <select
                  id="teacher-assignment-chapter"
                  value={chapterId}
                  onChange={(event) => setChapterId(event.target.value)}
                  className="h-10 w-full rounded-md border border-[#d1d5db] bg-white px-3 text-sm"
                >
                  <option value="">{chaptersLoaded ? "Alege un capitol" : "Se încarcă traseele…"}</option>
                  {chapters.map((chapter) => {
                    const subjectId = getInvataSubjectForChapter(chapter)
                    const prefix = subjectId ? INVATA_SUBJECT_LABEL[subjectId] : "Traseu"
                    return (
                      <option key={chapter.id} value={chapter.id}>
                        {prefix} · {chapter.title}
                      </option>
                    )
                  })}
                </select>
                <p className="text-xs text-[#6b7280]">
                  Lista include traseele de fizică, matematică și informatică. Capitolele materiei clasei apar primele.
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
              ) : (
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
  )
}
