"use client"

import Link from "next/link"
import { CalendarTools, type Draft } from "./calendar-tools"
import { save } from "@/app/comunitate/meditatii/actions"
import type { Student } from "@/app/comunitate/meditatii/data"
import { useEffect, useRef, useState, type PointerEvent } from "react"
import { useRouter } from "next/navigation"
import { addDays, format } from "date-fns"
import { ro } from "date-fns/locale"
import { ChevronLeft, ChevronRight } from "lucide-react"

type Lesson = {
  id: string
  day: string
  hour: string
  title: string
  details: string
  link: string | null
  attendees: { id: string, name: string, grade: string, group: string | null }[]
}
type Props = { students: Student[], days: string[], today: string, time: string, events: Lesson[], next: Lesson | null }
const hub = "/comunitate/meditatii"
const rowHeight = 62
const duration = 120
const hours = Array.from({length: 24}, (_, hour) => hour)
const colors = ["bg-violet-100 text-violet-950 border-violet-500", "bg-teal-100 text-teal-950 border-teal-600", "bg-sky-100 text-sky-950 border-sky-600"]
const date = (day: string) => new Date(day + "T12:00")
const label = (day: string, pattern: string) => format(date(day), pattern, {locale: ro})

function minutes(time: string) {
  const [hour, minute] = time.split(":").map(Number)
  return hour * 60 + minute
}

// Allocate separate columns only within a cluster of overlapping lessons.
function position(lessons: Lesson[]) {
  const clusters: { end: number, lanes: number[], items: { lesson: Lesson, lane: number }[] }[] = []
  for (const lesson of lessons) {
    const start = minutes(lesson.hour)
    let cluster = clusters.at(-1)
    if (!cluster || cluster.end <= start) {
      cluster = {end: 0, lanes: [], items: []}
      clusters.push(cluster)
    }
    const available = cluster.lanes.findIndex(end => end <= start)
    const lane = available < 0 ? cluster.lanes.length : available
    cluster.end = start + duration
    cluster.lanes[lane] = cluster.end
    cluster.items.push({ lesson, lane })
  }
  return clusters.flatMap(c => c.items.map(item => ({...item, width: 100 / c.lanes.length})))
}

export function WeekGrid({students, days, today, time, events, next}: Props) {
  const router = useRouter()
  const viewport = useRef<HTMLDivElement>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [preview, setPreview] = useState<Draft | null>(null)
  const [notice, setNotice] = useState("")
  const [saving, setSaving] = useState(false)
  const drag = useRef<{x: number, y: number, offset: number, moved: boolean} | null>(null)
  const suppressClick = useRef(false)

  function startDrag(e: PointerEvent<HTMLAnchorElement>) {
    if (saving || !e.isPrimary || e.button !== 0) return
    suppressClick.current = false
    const offset = e.clientY - e.currentTarget.getBoundingClientRect().top
    drag.current = {x: e.clientX, y: e.clientY, offset, moved: false}
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  function destination(e: PointerEvent<HTMLAnchorElement>) {
    const origin = drag.current
    if (!origin) return null
    if (!origin.moved && Math.hypot(e.clientX-origin.x, e.clientY-origin.y) < 6) return null
    origin.moved = true
    const column = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-day]")
    if (!column?.dataset.day) return null
    const y = e.clientY - column.getBoundingClientRect().top - origin.offset
    const start = Math.max(0, Math.min(1425, Math.round(y * 4 / rowHeight) * 15))
    const hour = String(Math.floor(start / 60)).padStart(2,"0") + ":" + String(start % 60).padStart(2,"0")
    return { day: column.dataset.day, hour, kind: "session" }
  }

  async function drop(e: PointerEvent<HTMLAnchorElement>, lesson: Lesson) {
    if (!drag.current) return
    const target = destination(e)
    suppressClick.current = drag.current.moved
    drag.current = null
    setPreview(null)
    if (!target || (target.day === lesson.day && target.hour === lesson.hour)) return
    const form = new FormData()
    const fields = { op:"move", entry:lesson.id, day:target.day, hour:target.hour,
      originalDay:lesson.day, originalHour:lesson.hour }
    for (const [key,value] of Object.entries(fields)) form.set(key,value)
    setSaving(true)
    setNotice("Se mută ședința…")
    try {
      const result = await save("",form)
      setNotice(result === "Salvat." ? "Ședință mutată la " + label(target.day,"d MMM") + ", " + target.hour : result)
    } catch {
      setNotice("Verifică programul. Conexiunea a fost întreruptă.")
    } finally {
      setSaving(false)
      router.refresh()
    }
  }

  const monday = days[0]
  const current = days.indexOf(today)
  const firstHour = Math.min(8, ...events.map(e => Math.floor(minutes(e.hour)/60)))
  useEffect(() => {
    const panel = viewport.current
    if (!panel) return
    panel.scrollTop = Math.max(0, firstHour - 1) * rowHeight
    panel.scrollLeft = Math.max(0, current - 1) * ((panel.scrollWidth - 58) / 7)
  }, [monday, firstHour, current])
  useEffect(() => {
    function refresh() {
      if (!document.hidden) router.refresh()
    }
    const timer = window.setInterval(refresh, 60000)
    document.addEventListener("visibilitychange", refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener("visibilitychange", refresh)
    }
  }, [router])
  const weekUrl = (delta: number) => "?week=" + format(addDays(date(monday), delta), "yyyy-MM-dd")
  const grid = "grid grid-cols-[58px_repeat(7,minmax(0,1fr))]"
  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <CalendarTools students={students} day={current < 0 ? monday : today} draft={draft} change={setDraft}/>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="flex flex-wrap items-center gap-2 border-b px-3 py-3 sm:px-6">
        <Link href="/dashboard" className="rounded-full border px-4 py-2 text-sm font-medium hover:bg-zinc-50">Azi</Link>
        <Link href={weekUrl(-7)} aria-label="Săptămâna precedentă" className="rounded-full p-2 hover:bg-zinc-100"><ChevronLeft size={19}/></Link>
        <Link href={weekUrl(7)} aria-label="Săptămâna următoare" className="rounded-full p-2 hover:bg-zinc-100"><ChevronRight size={19}/></Link>
        <h1 className="text-sm font-semibold sm:text-xl">{label(monday, "d MMM")} – {label(days[6], "d MMM yyyy")}</h1>
        <span role="status" className="ml-auto text-sm text-violet-700">{notice}</span>
      </header>
      {next && <details className="border-b bg-violet-50 px-4 py-2 text-sm sm:px-6">
        <summary className="cursor-pointer truncate text-violet-950">
          <strong>Următoarea · {label(next.day, "EEE d MMM")} la {next.hour}</strong> · {next.attendees.map(p => p.name + (p.grade ? " ("+p.grade+")" : "")).join(", ")} · {next.title}
        </summary>
        <div className="max-h-36 overflow-auto py-2">
          <p className="font-semibold">{next.title}</p>
          {next.attendees.map(p => <Link className="block underline" key={p.id} href={hub+"?student="+p.id+"&week="+next.day}>{p.name} · Clasa {p.grade || "nespecificată"} {p.group && " · "+p.group}</Link>)}
          <p className="whitespace-pre-wrap">{next.details}</p>
          {next.link && <a className="underline" href={next.link}>Deschide linkul ședinței</a>}
        </div>
      </details>}
      <div ref={viewport} className="min-h-0 flex-1 overflow-auto overscroll-contain">
        <div className="min-w-[875px]">
          <div className={grid+" sticky top-0 z-30 border-b bg-white"}>
            <div className="sticky left-0 bg-white" />
            {days.map(day => <div key={day} className="flex flex-col items-center gap-1 py-2">
              <span className="text-xs font-medium uppercase text-zinc-500">{label(day,"EEE")}</span>
              <span className={"grid size-9 place-items-center rounded-full text-xl "+(day===today?"bg-violet-700 text-white":"")}>{Number(day.slice(8))}</span>
            </div>)}
          </div>
          <div className={grid}>
            <div className="sticky left-0 z-20 bg-white text-right text-xs text-zinc-500">
              {hours.map(h => <div key={h} style={{height:rowHeight}} className="pr-2">{h>0 && <span className="block -translate-y-1/2">{String(h).padStart(2,"0")}:00</span>}</div>)}
            </div>
            {days.map(day => (
              <div key={day} data-day={day} className={"relative border-l border-zinc-200 "+(day===today?"bg-violet-50/40":"")}>
                {hours.map(h => (
                  <div key={h} style={{height:rowHeight}} className="border-b border-zinc-200">
                    {["00", "30"].map(part => {
                      const hour = String(h).padStart(2,"0")+":"+part
                      return <button key={part} aria-label={"Meditație nouă · "+day+" "+hour}
                        title={hour} className="block h-1/2 w-full cursor-pointer hover:bg-violet-100/70 focus-visible:bg-violet-100"
                        onClick={() => setDraft({day, hour, kind:"session"})}/>
                    })}
                  </div>
                ))}
                {preview?.day === day && (
                  <div className="pointer-events-none absolute inset-x-0 z-10 rounded-lg border-2 border-dashed border-violet-600 bg-violet-100/90 p-1 text-sm font-semibold text-violet-900"
                    style={{top:minutes(preview.hour)*rowHeight/60, height:Math.min(duration,1440-minutes(preview.hour))*rowHeight/60}}>
                    {preview.hour}
                  </div>
                )}
                {position(events.filter(e => e.day===day)).map(({lesson,lane,width}) => {
                  const start = minutes(lesson.hour)
                  const names = lesson.attendees.map(p=>p.name).join(", ")
                  const color = colors[(lesson.attendees[0]?.id.charCodeAt(0) || 0) % colors.length]
                  return <Link key={lesson.id} href={hub+"?week="+day+"#session-"+lesson.id}
                    draggable={false}
                    onPointerDown={startDrag}
                    onPointerMove={e => { if (drag.current && e.isPrimary) setPreview(destination(e)) }}
                    onPointerUp={e => { if (e.isPrimary) void drop(e, lesson) }}
                    onPointerCancel={() => { drag.current = null; setPreview(null) }}
                    onClick={e => {
                      if (suppressClick.current && e.detail > 0) e.preventDefault()
                      suppressClick.current = false
                    }}
                    title={lesson.hour+" · "+names+" · "+lesson.title}
                    style={{top:start*rowHeight/60, height:Math.max(22,Math.min(duration,1440-start)*rowHeight/60-2), left:lane*width+"%", width:"calc("+width+"% - 3px)"}}
                    className={"absolute touch-none cursor-grab select-none overflow-hidden rounded-lg border-l-4 active:cursor-grabbing px-2 py-1 text-xs hover:brightness-95 focus:z-10 "+color}>
                    <strong className="block">{lesson.hour} · {names}</strong>
                    <span className="mt-1 block">{lesson.title}</span>
                    <span>{lesson.attendees.map(p=>p.grade).filter(Boolean).join(", ")}</span>
                  </Link>
                })}
                {day===today && <div style={{top:minutes(time)*rowHeight/60}} className="pointer-events-none absolute inset-x-0 z-10 h-0.5 bg-red-500"><span className="absolute -left-1 -top-1 size-2.5 rounded-full bg-red-500"/></div>}
              </div>
            ))}
          </div>
        </div>
      </div>
      </div>
    </div>
  )
}
