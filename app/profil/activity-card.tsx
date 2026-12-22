"use client"

import { useTabFreshness } from "@/hooks/use-tab-freshness"
import { useEffect, useState } from "react"
import { BookOpen, CalendarDays, ClipboardCheck, GraduationCap } from "lucide-react"
import { supabase } from "@/lib/supabaseClient"
import { cn } from "@/lib/utils"

import type { ProfileInsights } from "@/app/api/profile/stats/route"
import { Tracker, type ActivityDay } from "./tracker"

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

type ProfileActivity = {
  days: ActivityDay[] | null
  lessons: number | null
}

function getCalendar() {
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Bucharest" }).format(new Date())
  const midnight = new Date(today)
  const weekday = (midnight.getUTCDay() + 6) % 7
  const start = midnight.getTime() - (weekday + (WEEKS - 1) * 7) * DAY_MS
  return { today, start }
}

export function ProfileActivityCard({ userId, grade, elo }: { userId: string; elo?: number; grade?: string | number | null }) {
  const activityRead = useTabFreshness(userId)
  const [activity, setActivity] = useState<ProfileActivity | null>(null)
  const [{ today, start }] = useState(getCalendar)

  useEffect(() => {
    if (activityRead.fresh()) return
    const controller = new AbortController()
    const { signal } = controller

    async function load() {
      const [daily, pathLessons, catalogLessons] = await Promise.all([
        supabase.from("daily_activity")
          .select("activity_date, time_minutes, problems_solved")
          .eq("user_id", userId)
          .gte("activity_date", new Date(start + (WEEKS - 4) * 7 * DAY_MS).toISOString().slice(0, 10))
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
      ])

      if (signal.aborted) return
      setActivity({
        days: daily.data,
        lessons: pathLessons.error || catalogLessons.error
          ? null
          : (pathLessons.count ?? 0) + (catalogLessons.count ?? 0),
      })
      if (!daily.error && !pathLessons.error && !catalogLessons.error) activityRead.complete()
    }

    void load()
    return () => controller.abort()
  }, [userId, start, today, activityRead])

  return (
    <div className="relative !-mt-7 rounded-t-[2rem] bg-white px-4 pb-4 pt-9 sm:px-7">
      <Tracker elo={elo} days={activity?.days} lessons={activity?.lessons} today={today}>
        {details => <Heatmap details={details} today={today} start={start} grade={grade} lessons={activity?.lessons} />}
      </Tracker>
    </div>
  )
}

function Heatmap({ details, today, start, grade, lessons }: {
  details: ProfileInsights["details"]
  today: string
  start: number
  grade?: string | number | null
  lessons?: number | null
}) {
  const days = details ? details.heatmap : Array.from({ length: WEEKS * 7 }, (_, index) => ({
    activity_date: new Date(start + index * DAY_MS).toISOString().slice(0, 10),
    activity_level: (index * 7 + Math.floor(index / 4)) % 5,
  }))
  const levels = new Map(days?.map(day => [day.activity_date, day.activity_level]))
  const activeDays = days?.filter(day => day.activity_level > 0).length
  const gradeValue = String(grade ?? "").trim()
  const stats = [
    { label: "Teme finalizate", value: details?.homework, icon: ClipboardCheck },
    { label: "Clasă", value: schoolGrades[gradeValue] ?? (gradeValue || null), icon: GraduationCap },
    { label: "Lecții finalizate", value: lessons, icon: BookOpen },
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
          {days === null ? (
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
