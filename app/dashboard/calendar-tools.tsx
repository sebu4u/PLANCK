"use client"

import Link from "next/link"
import { CalendarDays, ClipboardList, FileText, GraduationCap, Plus, Users, BookOpen } from "lucide-react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { CreateEntry } from "@/app/comunitate/meditatii/forms"
import type { Student } from "@/app/comunitate/meditatii/data"

export type Draft = { day: string, hour: string, kind: string }
const tools = [
  { title: "Meditație nouă", kind: "session", icon: Plus },
  { title: "Temă nouă", kind: "homework", icon: ClipboardList },
  { title: "Adaugă material", kind: "material", icon: FileText },
  { title: "Rezultat simulare", kind: "exam", icon: GraduationCap },
  { title: "Actualizează nivelul", kind: "estimate", icon: BookOpen },
]
const row = "flex shrink-0 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium hover:bg-[#faf9f7] lg:w-full lg:py-3"
const icon = "grid size-9 place-items-center rounded-lg bg-[#f5f4f2]"

export function CalendarTools({ students, day, draft, change }: {
  students: Student[]
  day: string
  draft: Draft | null
  change: (draft: Draft | null) => void
}) {
  const groups = [...new Set(students.flatMap(s => s.group_name ? [s.group_name] : []))]
  return <>
    <aside className="catalog-sidebar-scroll flex shrink-0 gap-1 overflow-auto border-b p-2 lg:w-[260px] lg:flex-col lg:border-b-0 lg:border-r lg:px-4 lg:py-5">
      <h2 className="mb-3 hidden text-xs font-semibold uppercase tracking-[0.18em] text-[#2c2f33]/55 lg:block">Pregătire</h2>
      <Link href="/dashboard" className={row+" hidden bg-[#f5f4f2] lg:flex"}><span className={icon+" !bg-white"}><CalendarDays size={18}/></span>Calendar</Link>
      <Link href="/comunitate/meditatii" className={row}><span className={icon}><Users size={18}/></span>Elevii mei</Link>
      {tools.map(({kind, title, icon: Icon}) => (
        <button key={kind} className={row} onClick={() => change({day, hour:"16:00", kind})}>
          <span className={icon}><Icon size={18}/></span>{title}
        </button>
      ))}
    </aside>
    <Dialog open={!!draft} onOpenChange={open => { if (!open) change(null) }}>
      <DialogContent overlayClassName="!z-[400] bg-black/30" className="!z-[401] max-h-[88dvh] overflow-y-auto rounded-2xl bg-white sm:max-w-xl [&_label]:min-w-0 [&_label]:grow [&_label]:text-sm [&_input]:block [&_select]:block [&_textarea]:block [&_input]:w-full [&_select]:w-full [&_textarea]:w-full [&_input]:rounded-lg [&_select]:rounded-lg [&_textarea]:rounded-lg [&_input]:border [&_select]:border [&_textarea]:border [&_input]:p-2 [&_select]:p-2 [&_textarea]:p-2">
        <DialogTitle>{tools.find(t=>t.kind===draft?.kind)?.title}</DialogTitle>
        {draft && (students.length ?
          <CreateEntry students={students} groups={groups} today={draft.day} initialKind={draft.kind} hour={draft.hour} onSaved={()=>change(null)}/> :
          <Link className="text-violet-700 underline" href="/comunitate/meditatii">Adaugă primul elev</Link>)}
      </DialogContent>
    </Dialog>
  </>
}
