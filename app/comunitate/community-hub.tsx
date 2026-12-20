"use client"

import { useTabFreshness } from "@/hooks/use-tab-freshness"
import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, FlaskConical, GraduationCap, NotebookPen } from "lucide-react"
import { ClassroomCard } from "@/components/classrooms/classroom-card"
import { FloatingWeekCalendar } from "@/components/pregatire/floating-week-calendar"
import { PregatireHubTabBar } from "@/components/pregatire/pregatire-hub-tab-bar"
import { PregatireMonthCalendar } from "@/components/pregatire/month-calendar"
import { WorkshopCard } from "@/components/pregatire/workshop-card"
import { WorkshopMaterialsFeed } from "@/components/pregatire/workshop-materials-feed"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { getRecentClassroom } from "@/lib/classrooms/recent-classroom"
import type { ClassroomSummary, UserAssignmentListItem } from "@/lib/classrooms/types"
import { addDays, bucharestParts, formatWorkshopDayKey, formatWorkshopShortDateTime, startOfWeekMonday } from "@/lib/pregatire/dates"
import type { WorkshopMaterialsHubItem, WorkshopPublic } from "@/lib/pregatire/types"
import type { PregatireHubTab } from "@/lib/pregatire-hub-tab"
import { supabase } from "@/lib/supabaseClient"
import { cn } from "@/lib/utils"
import { TutoringForm } from "./tutoring-form"

type CommunityAssignment = Pick<UserAssignmentListItem, "id" | "title" | "classroom_id" | "classroom_name" | "deadline" | "kind">

const dayLabel = new Intl.DateTimeFormat("ro-RO", { day: "numeric", month: "short", timeZone: "Europe/Bucharest" })
const workshopDateLabel = new Intl.DateTimeFormat("ro-RO", { weekday: "short", day: "numeric", month: "short", timeZone: "Europe/Bucharest" })
const cardClass = "rounded-2xl border border-[#e5e7eb] bg-white p-4 shadow-sm"

async function loadPregatireData<T>(path: string, signal: AbortSignal): Promise<T> {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error("Sesiune indisponibilă")
  const response = await fetch(path, { headers: { Authorization: `Bearer ${token}` }, signal })
  if (!response.ok) throw new Error("Date indisponibile")
  return response.json() as Promise<T>
}

function assignmentHref(assignment: CommunityAssignment) {
  return `/classrooms/${assignment.classroom_id}/assignments/${assignment.id}`
}

function workshopHref(workshop: WorkshopPublic) {
  return `/pregatire/${workshop.id}`
}

function LinkedTask({ href, title, detail, kind }: {
  href: string
  title: string
  detail: string
  kind: "assignment" | "workshop"
}) {
  const Icon = kind === "assignment" ? NotebookPen : CalendarDays
  return (
    <Link href={href} className="flex items-center gap-2.5 rounded-xl border border-zinc-100 p-2.5 hover:border-violet-200 hover:bg-violet-50/50">
      <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", kind === "assignment" ? "bg-violet-100 text-violet-700" : "bg-amber-100 text-amber-800")}>
        <Icon className="size-4" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block break-words text-sm font-medium text-zinc-900">{title}</span>
        <span className="block break-words text-xs text-zinc-600">{detail}</span>
      </span>
      <ArrowRight className="size-3.5 shrink-0 text-zinc-500" aria-hidden />
    </Link>
  )
}

function RecentClassroomCard({ userId, classrooms }: { userId: string; classrooms: ClassroomSummary[] }) {
  const [recentId, setRecentId] = useState<string | null>(null)

  useEffect(() => {
    const refresh = () => setRecentId(getRecentClassroom(userId))
    refresh()
    window.addEventListener("storage", refresh)
    window.addEventListener("pageshow", refresh)
    return () => {
      window.removeEventListener("storage", refresh)
      window.removeEventListener("pageshow", refresh)
    }
  }, [userId])

  const recent = classrooms.find(({ id }) => id === recentId)
  const active = classrooms.filter(({ archived_at }) => !archived_at)
  const classroom = recent ?? active.find(({ role }) => role === "student") ?? active[0]

  return (
    <section aria-labelledby="community-classrooms" className="order-1 min-w-0 burger:shrink-0">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 id="community-classrooms" className="text-sm font-semibold text-zinc-900">
          {recent ? "Ultima clasă accesată" : "Clasa mea"}
        </h2>
        <Link href="/classrooms" className="text-sm font-medium text-violet-700 hover:underline">
          Toate clasele
        </Link>
      </div>
      {classroom ? (
        <ClassroomCard classroom={classroom} compact />
      ) : (
        <div className={cn(cardClass, "flex flex-wrap items-center justify-between gap-3")}>
          <p className="text-sm text-zinc-600">Încă nu ești în nicio clasă.</p>
          <Button asChild size="sm" variant="outline">
            <Link href="/classrooms/join">Intră cu un cod</Link>
          </Button>
        </div>
      )}
    </section>
  )
}

export function CommunityHub({ userId, classrooms, assignments, tutoringLabel }: {
  userId: string
  classrooms: ClassroomSummary[]
  tutoringLabel: string | null
  assignments: CommunityAssignment[]
}) {
  const router = useRouter()
  const [tab, setTab] = useState<PregatireHubTab>("pregatiri")
  const [workshops, setWorkshops] = useState<WorkshopPublic[] | null>(null)
  const [materials, setMaterials] = useState<WorkshopMaterialsHubItem[] | null>(null)
  const [workshopsError, setWorkshopsError] = useState(false)
  const [materialsError, setMaterialsError] = useState(false)
  const [enrolledOnly, setEnrolledOnly] = useState(false)
  const [week, setWeek] = useState(() => startOfWeekMonday(new Date()))
  const [monthView, setMonthView] = useState(() => bucharestParts())
  const [selectedDay, setSelectedDay] = useState<string | null>(null)
  const workshopsRead = useTabFreshness(userId)
  const needsMaterials = tab !== "pregatiri" && materials === null

  useEffect(() => {
    if (workshopsRead.fresh()) return
    const controller = new AbortController()
    void loadPregatireData<{ workshops: WorkshopPublic[] }>("/api/pregatire", controller.signal)
      .then(({ workshops }) => {
        if (controller.signal.aborted) return
        workshopsRead.complete()
        setWorkshopsError(false)
        setWorkshops(workshops)
      })
      .catch(() => { if (!controller.signal.aborted) setWorkshopsError(true) })
    return () => controller.abort()
  }, [workshopsRead])

  useEffect(() => {
    if (!needsMaterials) return
    const controller = new AbortController()
    void loadPregatireData<{ items: WorkshopMaterialsHubItem[] }>("/api/pregatire/materials", controller.signal)
      .then(({ items }) => {
        if (controller.signal.aborted) return
        setMaterialsError(false)
        setMaterials(items)
      })
      .catch(() => { if (!controller.signal.aborted) setMaterialsError(true) })
    return () => controller.abort()
  }, [needsMaterials])

  const enrolled = useMemo(() => (workshops ?? []).filter(({ unlocked }) => unlocked), [workshops])
  const tasks = useMemo(() => {
    return [
      ...assignments.flatMap((assignment) => assignment.deadline ? [{
        key: `assignment:${assignment.id}`,
        href: assignmentHref(assignment),
        title: assignment.title,
        detail: `${assignment.classroom_name} · ${formatWorkshopShortDateTime(assignment.deadline)}`,
        date: assignment.deadline,
        kind: "assignment" as const,
      }] : []),
      ...enrolled.filter(({ status }) => status !== "postponed").map((workshop) => ({
        key: `workshop:${workshop.id}`,
        href: workshopHref(workshop),
        title: workshop.title,
        detail: formatWorkshopShortDateTime(workshop.starts_at),
        date: workshop.starts_at,
        kind: "workshop" as const,
      })),
    ].map((task) => ({ ...task, day: formatWorkshopDayKey(task.date) }))
      .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
  }, [assignments, enrolled])

  const deadlineDays = useMemo(() => new Set(tasks.filter(({ kind }) => kind === "assignment").map(({ day }) => day)), [tasks])
  const firstDay = formatWorkshopDayKey(week.toISOString())
  const weekEnd = addDays(week, 6)
  const lastDay = formatWorkshopDayKey(weekEnd.toISOString())
  const agendaRange = selectedDay
    ? dayLabel.format(new Date(`${selectedDay}T12:00:00Z`))
    : dayLabel.formatRange(week, weekEnd)
  const weekTasks = tasks.filter(({ day }) => selectedDay ? day === selectedDay : day >= firstDay && day <= lastDay)
  const visibleWorkshops = (enrolledOnly ? enrolled : workshops ?? [])
    .filter((workshop) => !selectedDay || formatWorkshopDayKey(workshop.starts_at) === selectedDay)

  function changeWeek(date: Date) {
    setWeek(startOfWeekMonday(date))
    setMonthView(bucharestParts(date))
    setSelectedDay(null)
  }

  function changeMonth(year: number, month: number) {
    changeWeek(new Date(Date.UTC(year, month - 1, 1, 12)))
  }

  function selectDay(day: string | null) {
    if (day) {
      const date = new Date(`${day}T12:00:00Z`)
      setWeek(startOfWeekMonday(date))
      setMonthView(bucharestParts(date))
    }
    setSelectedDay(day)
  }

  if (!classrooms.length) {
    return (
      <div className="flex min-h-[calc(100dvh-8rem-env(safe-area-inset-bottom,0px))] flex-col items-center justify-center px-6 py-6 text-center burger:h-full burger:min-h-0">
        <div className="mb-5 rounded-full bg-violet-100 p-5 text-violet-700">
          <GraduationCap aria-hidden className="size-10" strokeWidth={1.6} />
        </div>
        <h1 className="max-w-sm text-xl font-semibold tracking-tight text-zinc-900">
          Pentru a continua, trebuie să intri într-o clasă.
        </h1>
        <Button asChild className="mt-6 rounded-full bg-violet-600 px-6 text-white hover:bg-violet-700">
          <Link href="/classrooms/join">Intră într-o clasă</Link>
        </Button>
      </div>
    )
  }

  return (
    <div data-insight-activity={tab}
      data-insight-deadlines={weekTasks.filter(task => task.kind === "assignment").map(task => task.day).join(",")}
      className={cn(
      "mx-auto max-w-6xl tablet:max-burger:max-w-3xl px-4 pb-6 pt-4 sm:px-6 burger:flex burger:h-full burger:flex-col burger:gap-4 burger:pb-4",
      tab === "pregatiri" && "pb-24 burger:pb-4",
    )}>
      <header className="hidden shrink-0 items-center justify-between gap-3 burger:flex">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">Comunitate</h1>
        <Dialog>
          <DialogTrigger asChild>
            <Button className="rounded-full bg-violet-600 text-white hover:bg-violet-700">
              <FlaskConical className="size-4" aria-hidden />
              Meditații la fizică
            </Button>
          </DialogTrigger>
          <DialogContent overlayClassName="!z-[400] bg-black/30" className="!z-[401] max-h-[85dvh] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-2xl bg-white p-5">
            <div className="space-y-1.5 pr-5">
              <DialogTitle>Înscriere la meditații la fizică</DialogTitle>
              <DialogDescription>Lasă un număr de contact al tău sau al unui părinte pentru detalii despre înscriere.</DialogDescription>
            </div>
            <TutoringForm />
          </DialogContent>
        </Dialog>
      </header>

      <div className="flex flex-col gap-4 burger:grid burger:min-h-0 burger:flex-1 burger:grid-cols-[minmax(17rem,21rem)_minmax(0,1fr)] burger:gap-6 tablet:burger:gap-4 tablet:burger:grid-cols-[minmax(17rem,30%)_minmax(0,1fr)]">
        <aside className="contents burger:flex burger:min-h-0 burger:min-w-0 burger:flex-col burger:gap-3" aria-label="Clasă, calendar și agendă">
          {tutoringLabel && <Link href="/comunitate/meditatii" className="rounded-xl border border-violet-200 bg-white px-4 py-3 font-semibold text-violet-800">{tutoringLabel} →</Link>}
          <RecentClassroomCard key={userId} userId={userId} classrooms={classrooms} />
          <div className="hidden shrink-0 burger:order-2 burger:block">
            <PregatireMonthCalendar
              workshops={enrolled}
              deadlineDays={deadlineDays}
              year={monthView.year}
              month={monthView.month}
              selectedDay={selectedDay}
              onSelectDay={selectDay}
              onMonthChange={changeMonth}
              compact
              className="[@media(max-height:640px)]:[&_button[aria-pressed]]:min-h-5 [@media(max-height:640px)]:[&_button[aria-pressed]]:py-0.5"
            />
          </div>
          <section
            className={cn(cardClass, "order-3 burger:flex burger:min-h-0 burger:flex-1 burger:flex-col", tab !== "pregatiri" && "hidden burger:flex")}
            aria-labelledby="community-agenda"
          >
            <div className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-1">
              <div>
                <h2 id="community-agenda" className="font-semibold text-zinc-900">{selectedDay ? "Agenda zilei" : "Agenda săptămânii"}</h2>
                <p className="text-xs text-zinc-600">{agendaRange}</p>
              </div>
              <div className="flex items-center gap-1">
                <Button type="button" size="icon" variant="ghost" className="size-7" aria-label="Săptămâna anterioară din agendă" onClick={() => changeWeek(addDays(week, -7))}>
                  <ChevronLeft className="size-4" />
                </Button>
                <Button type="button" size="sm" variant="ghost" className="h-7 px-2" onClick={() => changeWeek(new Date())}>Azi</Button>
                <Button type="button" size="icon" variant="ghost" className="size-7" aria-label="Săptămâna următoare din agendă" onClick={() => changeWeek(addDays(week, 7))}>
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
            <div className="dashboard-scrollbar space-y-2 burger:min-h-0 burger:overflow-y-auto burger:overscroll-y-contain">
              {weekTasks.length ? weekTasks.map(({ key, ...task }) => <LinkedTask key={key} {...task} />) : (
                <p className="text-sm text-zinc-600">
                  {workshopsError
                    ? "Pregătirile din agendă nu au putut fi încărcate."
                    : workshops === null ? "Se încarcă agenda…" : "Nicio pregătire sau temă programată."}
                </p>
              )}
            </div>
          </section>
        </aside>

        <div className="contents burger:flex burger:min-h-0 burger:min-w-0 burger:flex-col burger:gap-4">
          <PregatireHubTabBar value={tab} onChange={setTab} className="order-2 shrink-0" />
          <section
            role="tabpanel"
            tabIndex={0}
            aria-labelledby={`pregatire-hub-tab-${tab}`}
            className="dashboard-scrollbar order-4 min-w-0 space-y-4 focus-visible:outline-2 focus-visible:outline-violet-500 burger:min-h-0 burger:flex-1 burger:overflow-y-auto burger:overscroll-y-contain burger:pr-2"
          >
            {tab === "pregatiri" ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-zinc-900">{enrolledOnly ? "Pregătirile mele" : "Toate pregătirile"}</h2>
                  <Button type="button" size="sm" variant={enrolledOnly ? "default" : "outline"} aria-pressed={enrolledOnly} onClick={() => setEnrolledOnly((current) => !current)}>
                    Doar înscrierile mele
                  </Button>
                </div>
                {selectedDay ? (
                  <Button type="button" size="sm" variant="ghost" onClick={() => setSelectedDay(null)}>
                    Arată toate zilele
                  </Button>
                ) : null}
                {workshopsError || workshops === null || visibleWorkshops.length === 0 ? (
                  <p className={cn(cardClass, "text-sm text-zinc-600")} role="status">
                    {workshopsError ? "Pregătirile nu au putut fi încărcate." : workshops === null ? "Se încarcă pregătirile…" : "Nu există pregătiri pentru selecția curentă."}
                  </p>
                ) : (
                  <div className="grid gap-3">
                    {visibleWorkshops.map((workshop) => (
                      <div key={workshop.id}>
                        {workshop.status !== "postponed" ? (
                          <p className="mb-1 px-1 text-xs font-medium text-zinc-600">{workshopDateLabel.format(new Date(workshop.starts_at))}</p>
                        ) : null}
                        <WorkshopCard workshop={workshop} href={workshopHref(workshop)} />
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <>
                {tab === "teme" ? (
                  <section className={cardClass} aria-labelledby="community-assignment-list">
                    <h2 id="community-assignment-list" className="mb-3 font-semibold text-zinc-900">Teme și teste din clase</h2>
                    {assignments.length ? (
                      <div className="space-y-2">
                        {assignments.map((assignment) => (
                          <LinkedTask key={assignment.id} kind="assignment" href={assignmentHref(assignment)} title={assignment.title}
                            detail={`${assignment.classroom_name} · ${assignment.kind === "test" ? "Test" : "Temă"}${assignment.deadline ? ` · ${formatWorkshopShortDateTime(assignment.deadline)}` : ""}`}
                          />
                        ))}
                      </div>
                    ) : <p className="text-sm text-zinc-600">Nu ai teme sau teste în clasele tale.</p>}
                  </section>
                ) : null}
                <h2 className="text-lg font-semibold text-zinc-900">{tab === "teme" ? "Teme de la pregătiri" : "Notițe de la pregătiri"}</h2>
                {materialsError ? (
                  <p className={cn(cardClass, "text-sm text-zinc-600")} role="status">Materialele nu au putut fi încărcate.</p>
                ) : (
                  <WorkshopMaterialsFeed
                    kind={tab === "teme" ? "homework" : "notes"}
                    items={materials ?? []}
                    loading={materials === null}
                    onSelect={(workshop) => router.push(workshopHref(workshop))}
                  />
                )}
              </>
            )}
          </section>
        </div>
      </div>

      <FloatingWeekCalendar
        visible={tab === "pregatiri"}
        workshops={enrolled}
        deadlineDays={deadlineDays}
        weekAnchor={week}
        selectedDay={selectedDay}
        onSelectDay={selectDay}
        onMonthChange={changeMonth}
      />
    </div>
  )
}
