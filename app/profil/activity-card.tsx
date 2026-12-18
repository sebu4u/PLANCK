"use client"

import { useTabFreshness } from "@/hooks/use-tab-freshness"
import { useEffect, useState } from "react"
import { BookOpen, CalendarDays, ClipboardCheck, GraduationCap } from "lucide-react"
import { supabase } from "@/lib/supabaseClient"
import { cn } from "@/lib/utils"

const WEEKS = 13
const DAY_MS = 86_400_000
const LEVELS = ["bg-zinc-100", "bg-violet-200", "bg-violet-400", "bg-violet-600", "bg-violet-800"]
const dateLabel = new Intl.DateTimeFormat("ro-RO", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
})
const schoolGrades: Record<string, string> = { "9": "IX", "10": "X", "11": "XI", "12": "XII" }

type ActivityDay = { activity_date: string; activity_level: number }
type ProfileActivity = {
  days: ActivityDay[] | null
  homework: number | null
  lessons: number | null
}

type HomeworkRow = {
  learning_path_chapter_id: string | null
  assignment_problems: { problem_id: string }[]
  submissions: { problem_id: string }[]
  learning_path_chapters: {
    learning_path_lessons: {
      learning_path_lesson_items: { user_learning_path_item_progress: { item_id: string }[] }[]
    }[]
  } | null
}

function getCalendar() {
  const today = new Date().toISOString().slice(0, 10)
  const midnight = new Date(today)
  const weekday = (midnight.getUTCDay() + 6) % 7
  const start = midnight.getTime() - (weekday + (WEEKS - 1) * 7) * DAY_MS
  return { today, start }
}

async function countCompletedHomework(userId: string, signal: AbortSignal) {
  const pageSize = 200
  let count = 0

  for (let offset = 0; !signal.aborted; offset += pageSize) {
    const { data, error } = await supabase
      .from("assignments")
      .select(`
        id, learning_path_chapter_id,
        classrooms!inner(classroom_members!inner(user_id, role)),
        assignment_problems(problem_id),
        submissions(problem_id),
        learning_path_chapters(
          learning_path_lessons(is_active, learning_path_lesson_items(id, user_learning_path_item_progress(item_id)))
        )
      `)
      .eq("classrooms.classroom_members.user_id", userId)
      .eq("classrooms.classroom_members.role", "student")
      .eq("submissions.student_id", userId)
      .eq("learning_path_chapters.learning_path_lessons.is_active", true)
      .eq("learning_path_chapters.learning_path_lessons.learning_path_lesson_items.user_learning_path_item_progress.user_id", userId)
      .eq("kind", "homework")
      .neq("status", "draft")
      .order("id")
      .range(offset, offset + pageSize - 1)
      .abortSignal(signal)
      .overrideTypes<HomeworkRow[], { merge: false }>()

    if (error || !data) return null

    for (const assignment of data) {
      if (assignment.learning_path_chapter_id) {
        const items = assignment.learning_path_chapters?.learning_path_lessons
          .flatMap((lesson) => lesson.learning_path_lesson_items) ?? []
        if (items.length && items.every((item) => item.user_learning_path_item_progress.length > 0)) count++
      } else {
        const submitted = new Set(assignment.submissions.map(({ problem_id }) => problem_id))
        const required = assignment.assignment_problems
        if (required.length && required.every(({ problem_id }) => submitted.has(problem_id))) count++
      }
    }

    if (data.length < pageSize) return count
  }

  return null
}

export function ProfileActivityCard({ userId, grade }: { userId: string; grade?: string | number | null }) {
  const activityRead = useTabFreshness(userId)
  const [activity, setActivity] = useState<ProfileActivity | null>(null)
  const [{ today, start }] = useState(getCalendar)

  useEffect(() => {
    if (activityRead.fresh()) return
    const controller = new AbortController()
    const { signal } = controller

    async function load() {
      const [daily, pathLessons, catalogLessons, homework] = await Promise.all([
        supabase.from("daily_activity")
          .select("activity_date, activity_level")
          .eq("user_id", userId)
          .gte("activity_date", new Date(start).toISOString().slice(0, 10))
          .lte("activity_date", today)
          .abortSignal(signal),
        supabase.from("user_learning_path_lesson_progress")
          .select("lesson_id", { count: "exact", head: true })
          .eq("user_id", userId)
          .abortSignal(signal),
        supabase.from("user_lesson_progress")
          .select("lesson_id", { count: "exact", head: true })
          .eq("user_id", userId)
          .abortSignal(signal),
        countCompletedHomework(userId, signal),
      ])

      if (signal.aborted) return
      if (!daily.error && !pathLessons.error && !catalogLessons.error && homework !== null) activityRead.complete()
      setActivity({
        days: daily.data,
        homework,
        lessons: pathLessons.error || catalogLessons.error
          ? null
          : (pathLessons.count ?? 0) + (catalogLessons.count ?? 0),
      })
    }

    void load()
    return () => controller.abort()
  }, [userId, start, today, activityRead])

  const levels = new Map(activity?.days?.map((day) => [day.activity_date, day.activity_level]))
  const activeDays = activity?.days?.filter((day) => day.activity_level > 0).length
  const gradeValue = String(grade ?? "").trim()
  const stats = [
    { label: "Teme finalizate", value: activity?.homework, icon: ClipboardCheck },
    { label: "Clasă", value: schoolGrades[gradeValue] ?? (gradeValue || null), icon: GraduationCap },
    { label: "Lecții finalizate", value: activity?.lessons, icon: BookOpen },
  ]

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5" aria-labelledby="profile-activity">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 id="profile-activity" className="flex items-center gap-2 font-semibold text-zinc-900">
          <CalendarDays className="size-4 text-violet-600" aria-hidden="true" />
          Activitate
        </h2>
        <p className="text-xs text-zinc-500">Ultimele 13 săptămâni</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(10rem,0.65fr)] lg:items-start">
        <dl className="grid grid-cols-3 gap-2 lg:order-last lg:grid-cols-1">
          {stats.map(({ label, value, icon: Icon }) => (
            <div key={label} className="min-w-0 rounded-xl bg-violet-50/70 px-2.5 py-2 sm:px-3">
              <dt className="flex items-center gap-1.5 text-xs text-zinc-600">
                <Icon className="hidden size-3.5 shrink-0 text-violet-600 sm:block" aria-hidden="true" />
                {label}
              </dt>
              <dd className="mt-0.5 break-words text-lg font-semibold tabular-nums text-zinc-900">
                {value ?? "—"}
              </dd>
            </div>
          ))}
        </dl>
        <div className="min-w-0">
          {!activity ? (
            <div className="h-32 animate-pulse rounded-xl bg-zinc-100" aria-label="Se încarcă activitatea" aria-busy="true" />
          ) : activity.days === null ? (
            <p className="text-sm text-zinc-500">Activitatea nu a putut fi încărcată.</p>
          ) : (
            <>
              <div className="flex gap-2">
                <div className="grid shrink-0 grid-rows-7 items-center gap-[3px] text-[9px] text-zinc-500" aria-hidden="true">
                  <span>Lun</span>
                  <span className="row-start-3">Mie</span>
                  <span className="row-start-5">Vin</span>
                  <span className="row-start-7">Dum</span>
                </div>
                <div className="grid w-full max-w-72 grid-flow-col grid-cols-[repeat(13,minmax(0,1fr))] grid-rows-7 gap-[3px]" aria-hidden="true">
                  {Array.from({ length: WEEKS * 7 }, (_, index) => {
                    const date = new Date(start + index * DAY_MS)
                    const day = date.toISOString().slice(0, 10)
                    const level = levels.get(day) ?? 0
                    const label = level ? `activitate ${level}/4` : "fără activitate"
                    return (
                      <span
                        key={day}
                        title={day <= today ? `${dateLabel.format(date)} · ${label}` : undefined}
                        className={cn(
                          "aspect-square rounded-[3px]",
                          day <= today && LEVELS[level],
                          day === today && "ring-1 ring-inset ring-violet-500",
                        )}
                      />
                    )
                  })}
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
                <span>{activeDays} {activeDays === 1 ? "zi activă" : "zile active"}</span>
                <div className="flex items-center gap-1" aria-hidden="true">
                  <span>Mai puțin</span>
                  {LEVELS.map((level) => <span key={level} className={cn("size-2.5 rounded-[2px]", level)} />)}
                  <span>Mai mult</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
