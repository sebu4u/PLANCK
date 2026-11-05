"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight, BookOpen, Calculator, ClipboardList, Clock, ListChecks, Route } from "lucide-react"
import { cn } from "@/lib/utils"
import { MOBILE_BOTTOM_NAV_PADDING_CLASS } from "@/lib/mobile-app-nav"
import type { ExerseazaCountsBySubject } from "@/lib/exerseaza-counts"
import { PRACTICE_SUBJECTS, getPracticeSubjectLabel, type PracticeSubjectId } from "@/lib/practice-subject"
import {
  getProfesorResurseItems,
  type ProfesorResurseGroupId,
  type ProfesorResurseItem,
  type ProfesorResurseItemId,
} from "@/lib/profesor-resurse-config"

interface ResursePredareHubProps {
  teachingSubject: PracticeSubjectId | null
  counts: ExerseazaCountsBySubject
}

const ICONS: Record<ProfesorResurseItemId, typeof Calculator> = {
  exercitii: Calculator,
  grile: ListChecks,
  teste: ClipboardList,
  cursuri: BookOpen,
  trasee_invata: Route,
}

const GROUPS: { id: ProfesorResurseGroupId; title: string; hint: string }[] = [
  { id: "teme", title: "De dat la temă", hint: "Probleme, grile și teste din materia ta." },
  { id: "ora", title: "De folosit la oră", hint: "Lecții și trasee pe care le poți parcurge sau recomanda." },
]

function ResourceRow({ item }: { item: ProfesorResurseItem }) {
  const Icon = ICONS[item.id]
  const disabled = item.comingSoon || !item.href
  const body = (
    <>
      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f3f0ff] text-violet-700">
        <Icon className="h-5 w-5" strokeWidth={1.75} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="text-sm font-semibold text-[#111827]">{item.title}</span>
          {item.comingSoon ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#f3f4f6] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#6b7280]">
              <Clock className="h-3 w-3" />
              În curând
            </span>
          ) : null}
        </span>
        <span className="mt-0.5 block text-sm text-[#5f6368]">{item.description}</span>
      </span>
      <span className="hidden shrink-0 text-sm font-medium text-[#374151] sm:block">{item.countLabel}</span>
      {disabled ? null : <ArrowRight className="h-4 w-4 shrink-0 text-[#9ca3af]" aria-hidden />}
    </>
  )

  const className = cn(
    "flex items-center gap-3 px-4 py-3.5 sm:px-5",
    !disabled && "transition-colors hover:bg-[#faf8ff]",
    disabled && "opacity-70",
  )

  if (disabled || !item.href) {
    return <div className={className}>{body}</div>
  }

  return (
    <Link href={item.href} className={className}>
      {body}
    </Link>
  )
}

export function ResursePredareHub({ teachingSubject, counts }: ResursePredareHubProps) {
  const [pickedSubject, setPickedSubject] = useState<PracticeSubjectId>(teachingSubject ?? "fizica")
  useEffect(() => {
    if (teachingSubject) setPickedSubject(teachingSubject)
  }, [teachingSubject])
  const subject = pickedSubject
  const items = getProfesorResurseItems(subject, counts)
  const subjectLabel = getPracticeSubjectLabel(subject)

  return (
    <div className="relative h-[100dvh] overflow-hidden bg-white pt-14 burger:pt-16">
      <div className={cn("h-full overflow-y-auto bg-[#f6f5f3]", MOBILE_BOTTOM_NAV_PADDING_CLASS, "burger:pb-12")}>
        <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
          <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-[#111827] sm:text-3xl">Resurse de predare</h1>
              <p className="text-sm text-[#5f6368]">
                {`Materiale de ${subjectLabel.toLowerCase()}, gata de dat la temă sau de folosit la oră.`}
              </p>
            </div>
            <Link
              href="/profesor/teme"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#111827] px-4 py-2.5 text-sm font-semibold text-white"
            >
              Creează o temă
              <ArrowRight className="h-4 w-4" />
            </Link>
          </header>

          <div className="inline-flex rounded-full bg-white p-1 shadow-[0_1px_2px_rgba(15,23,42,0.06)]" role="tablist" aria-label="Materie">
            {PRACTICE_SUBJECTS.map((option) => {
              const active = option.id === subject
              return (
                <button
                  key={option.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setPickedSubject(option.id)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-sm font-medium",
                    active ? "bg-[#111827] text-white" : "text-[#374151] hover:bg-[#f3f4f6]",
                  )}
                >
                  {option.label}
                </button>
              )
            })}
          </div>

          {GROUPS.map((group) => {
            const groupItems = items.filter((item) => item.group === group.id)
            return (
              <section key={group.id} className="space-y-2">
                <div>
                  <h2 className="text-sm font-semibold text-[#111827]">{group.title}</h2>
                  <p className="text-sm text-[#6b7280]">{group.hint}</p>
                </div>
                <div className="divide-y divide-[#eceff3] overflow-hidden rounded-2xl border border-[#e7e5e4] bg-white">
                  {groupItems.map((item) => (
                    <ResourceRow key={item.id} item={item} />
                  ))}
                </div>
              </section>
            )
          })}
        </div>
      </div>
    </div>
  )
}
