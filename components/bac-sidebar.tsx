"use client"

import { useState } from "react"
import { ArrowLeft, CalendarDays, ChevronRight, FileText, ListFilter, X } from "lucide-react"
import { Drawer } from "vaul"
import type { BacSubjectSummary, BacYearGroup } from "@/lib/supabase-bac"
import styles from "./dashboard/free-mobile/mobile-dashboard.module.css"

export function paperTitle(name: string) {
  return name
    .replace(/^(Real și vocațional|Tehnologic) · /, "")
    .replace(/^(Subiect|Barem) Fizică \([^)]+\) - /, (_, kind) => kind === "Barem" ? "Barem · " : "")
    .replace(/^Simulare \([^)]+\)$/, "Simulare")
}

export function getProfile(name: string) {
  if (/tehnologic/i.test(name)) return "Tehnologic"
  if (/voca[țţt]ional|teoretic/i.test(name)) return "Real și vocațional"
}

interface Props {
  groups: BacYearGroup[]
  current?: BacSubjectSummary
  onSelect: (paper: BacSubjectSummary) => void
}

function SubjectList({ group, current, onSelect }: Omit<Props, "groups"> & { group: BacYearGroup }) {
  return (
    <div className="grid gap-2 burger:gap-1">
      {group.subjects.map(paper => (
        <button key={paper.id} aria-current={current?.id === paper.id ? "true" : undefined}
          onClick={() => onSelect(paper)}
          className="flex items-center gap-3 rounded-2xl border border-b-[3px] border-zinc-200 p-3 text-left hover:bg-violet-50 aria-[current=true]:border-violet-500 aria-[current=true]:bg-violet-50 burger:rounded-xl burger:border-0 burger:py-2">
          <FileText size={18} className="shrink-0 text-violet-600" />
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-medium text-zinc-500">{getProfile(paper.name) || "Fizică"}</span>
            <span className="block text-sm font-bold">{paperTitle(paper.name)}</span>
          </span>
          <ChevronRight className="size-4 shrink-0 text-zinc-500" />
        </button>
      ))}
    </div>
  )
}

export function BacSidebar({ groups, current, onSelect, compact }: Props & { compact: boolean }) {
  const [open, setOpen] = useState(false)
  const [mobileYear, setMobileYear] = useState<number>()
  const [expanded, setExpanded] = useState<number>()
  const chosen = groups.find(group => group.year === mobileYear)

  function yearButtons(mobile: boolean) {
    return groups.map(group => {
      const active = !mobile && expanded === group.year
      return (
        <div key={group.year}>
          <button aria-expanded={mobile ? undefined : active} aria-label={`Subiecte din ${group.year}`}
            onClick={event => {
              if (mobile) return setMobileYear(group.year)
              const container = event.currentTarget.parentElement
              setExpanded(active ? undefined : group.year)
              if (!active) requestAnimationFrame(() => container?.scrollIntoView({ block: "nearest" }))
            }}
            className={`flex w-full items-center gap-3 rounded-2xl border border-b-[3px] p-3 font-bold transition active:translate-y-px burger:rounded-xl burger:border-0 ${active || current?.year === group.year ? "border-violet-500 bg-violet-50 text-violet-800" : "border-zinc-200 bg-white hover:bg-zinc-50 burger:bg-transparent burger:hover:bg-zinc-50"}`}>
            <CalendarDays size={20} className="text-violet-600" />
            {group.year}
            <span className="ml-auto rounded-lg bg-zinc-100 px-2 py-1 text-xs text-zinc-600 burger:bg-transparent burger:text-zinc-500">{group.subjects.length}</span>
            <ChevronRight className={`size-4 text-zinc-500 transition-transform ${active ? "rotate-90" : ""}`} />
          </button>
          {active && <SubjectList group={group} current={current} onSelect={onSelect} />}
        </div>
      )
    })
  }

  return (
    <>
      <aside className="hidden min-h-0 flex-col bg-transparent px-4 py-6 burger:flex">
        <h2 className="mb-4 px-3 text-lg font-bold">Alege subiectul</h2>
        <div className="scrollbar-hide min-h-0 space-y-1 overflow-y-auto overscroll-contain">{yearButtons(false)}</div>
      </aside>
      <Drawer.Root open={open} onOpenChange={value => {
        if (value) setMobileYear(undefined)
        setOpen(value)
      }}>
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[90] px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] burger:hidden">
          <div className={`absolute inset-0 -top-5 bg-gradient-to-t from-white via-white to-transparent transition-opacity duration-300 motion-reduce:transition-none ${compact ? "opacity-0" : "opacity-100"}`} />
          <Drawer.Trigger
            className={`pointer-events-auto relative mx-auto flex w-full items-center justify-center gap-2 border-b-[3px] border-violet-800 bg-violet-600 font-bold text-white shadow-md transition-[max-width,height,border-radius,font-size] duration-300 ease-out active:translate-y-px motion-reduce:transition-none ${compact
              ? "h-11 max-w-[190px] rounded-full text-sm"
              : "h-12 max-w-[312px] rounded-2xl text-[15px]"}`}>
            <ListFilter size={18} /> Alege subiectul
          </Drawer.Trigger>
        </div>
        <Drawer.Portal>
          <Drawer.Overlay className={styles.pathOverlay} />
          <Drawer.Content aria-describedby={undefined} className={styles.pathSheet}>
            <div className="mx-auto mt-3 h-1 w-12 shrink-0 rounded-full bg-zinc-400" />
            <div className="relative my-2 flex min-h-12 items-center justify-center">
              {chosen && <button aria-label="Toți anii" onClick={() => setMobileYear(undefined)} className="absolute left-0 grid size-11 place-items-center"><ArrowLeft size={20} /></button>}
              <Drawer.Title className="text-lg font-bold">{chosen ? `Subiecte din ${chosen.year}` : "Alege subiectul"}</Drawer.Title>
              <Drawer.Close aria-label="Închide" className="absolute right-0 grid size-11 place-items-center"><X size={20} /></Drawer.Close>
            </div>
            <div key={mobileYear ?? "years"} className="min-h-0 space-y-3 overflow-y-auto overscroll-contain pb-1">
              {chosen ? <SubjectList group={chosen} current={current} onSelect={paper => {
                onSelect(paper)
                setOpen(false)
              }} /> : yearButtons(true)}
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </>
  )
}
