"use client"

import { useState } from "react"
import Link from "next/link"
import { PregatireMonthCalendar } from "@/components/pregatire/month-calendar"

type Event = { day:string, title:string, url:string }

export function StudentMonth({today, events}:{today:string, events:Event[]}) {
  const [year,month] = today.split("-").map(Number)
  const [view,setView] = useState({year,month})
  const [selected,setSelected] = useState<string|null>(today)
  const agenda = events.filter(e=>e.day===selected)
  return <section className="rounded-2xl shadow-[0_4px_14px_rgba(28,25,23,0.09)] border bg-white p-3">
    <PregatireMonthCalendar workshops={[]} deadlineDays={new Set(events.map(e=>e.day))}
      year={view.year} month={view.month} selectedDay={selected} onSelectDay={setSelected}
      onMonthChange={(year,month)=>{setView({year,month}); setSelected(null)}}/>
    {selected && <div className="space-y-2 border-t px-2 pt-3 text-sm">
      {agenda.length ? agenda.map(e=><Link className="block text-violet-700" key={e.url} href={e.url}>{e.title}</Link>)
        : <p className="text-zinc-500">Nicio activitate în această zi.</p>}
    </div>}
  </section>
}
