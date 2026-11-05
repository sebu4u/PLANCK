"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import type { HomepagePickerLesson, HomepagePickerPayload, HomepagePickerProblem, HomepagePickerSubject } from "@/lib/homepage-picker"

const DESKTOP_VISIBLE_COUNT = 12
const MOBILE_VISIBLE_COUNT = 5

const SUBJECT_FILTERS: { id: "toate" | HomepagePickerSubject; label: string }[] = [
  { id: "toate", label: "Toate" },
  { id: "fizica", label: "Fizică" },
  { id: "mate", label: "Matematică" },
  { id: "info", label: "Informatică" },
]

const DIFFICULTY_FILTERS = ["Toate", "Inițiere", "Ușor", "Mediu", "Avansat"] as const

type SubjectFilter = (typeof SUBJECT_FILTERS)[number]["id"]
type DifficultyFilter = (typeof DIFFICULTY_FILTERS)[number]

function lessonsSeeAllHref(subject: SubjectFilter): string {
  if (subject === "fizica") return "/invata/cursuri/fizica"
  if (subject === "mate") return "/invata/cursuri/mate"
  if (subject === "info") return "/invata/cursuri/info-cpp"
  return "/invata/cursuri"
}

function problemsSeeAllHref(subject: SubjectFilter): string {
  if (subject === "fizica") return "/probleme"
  if (subject === "mate") return "/matematica/probleme"
  if (subject === "info") return "/informatica/probleme"
  return "/exerseaza"
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
        active ? "bg-zinc-900 text-white" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900",
      )}
    >
      {children}
    </button>
  )
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: readonly string[]
  onChange: (value: string) => void
}) {
  return (
    <label className="min-w-0 flex-1">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-500">
        {label}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full appearance-none rounded-xl border border-gray-200 bg-white bg-[length:1rem] bg-[right_0.75rem_center] bg-no-repeat px-3 py-2.5 pr-9 text-sm font-medium text-gray-900 shadow-sm"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%236b7280' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m4 6 4 4 4-4'/%3E%3C/svg%3E\")",
        }}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  )
}

function ItemList({
  items,
  emptyLabel,
}: {
  items: HomepagePickerLesson[]
  emptyLabel: string
}) {
  if (items.length === 0) {
    return <p className="py-4 text-sm text-gray-500">{emptyLabel}</p>
  }

  return (
    <ul>
      {items.map((item, index) => (
        <li
          key={`${item.href}-${item.title}`}
          className={cn(
            "border-b border-gray-100 last:border-b-0",
            index >= MOBILE_VISIBLE_COUNT && "max-lg:hidden",
          )}
        >
          <Link
            href={item.href}
            className="group flex items-baseline justify-between gap-4 py-3"
          >
            <span className="min-w-0 text-sm font-medium leading-snug text-gray-900 transition-colors group-hover:text-[#7C5CFC] sm:text-base">
              {item.title}
            </span>
            <span className="shrink-0 text-xs text-gray-400">{item.subjectLabel}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function HomepagePickerSection() {
  const [subject, setSubject] = useState<SubjectFilter>("toate")
  const [difficulty, setDifficulty] = useState<DifficultyFilter>("Toate")
  const [payload, setPayload] = useState<HomepagePickerPayload | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    fetch("/api/homepage-picker", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("picker failed")
        return response.json() as Promise<HomepagePickerPayload>
      })
      .then((data) => {
        setPayload({
          lessons: Array.isArray(data.lessons) ? data.lessons : [],
          problems: Array.isArray(data.problems) ? data.problems : [],
        })
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return
        setFailed(true)
      })

    return () => controller.abort()
  }, [])

  const lessons = useMemo(() => {
    const source = payload?.lessons ?? []
    return source
      .filter((lesson) => subject === "toate" || lesson.subject === subject)
      .slice(0, DESKTOP_VISIBLE_COUNT)
  }, [payload, subject])

  const problems = useMemo(() => {
    const source = payload?.problems ?? []
    return source
      .filter((problem: HomepagePickerProblem) => {
        if (subject !== "toate" && problem.subject !== subject) return false
        if (difficulty !== "Toate" && problem.difficulty !== difficulty) return false
        return true
      })
      .slice(0, DESKTOP_VISIBLE_COUNT)
  }, [payload, subject, difficulty])

  return (
    <section
      id="home-picker"
      className="bg-white py-14 sm:py-16 lg:py-20"
      aria-labelledby="home-picker-heading"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <h2
          id="home-picker-heading"
          className="text-3xl font-bold leading-tight text-gray-900 sm:text-4xl"
        >
          Alege o lecție sau o problemă
        </h2>
        <p className="mt-3 max-w-2xl text-base text-gray-600 sm:text-lg">
          Fizică, matematică și informatică. Filtrează materia, iar la probleme și dificultatea.
        </p>

        <div className="mt-8 flex gap-3 lg:hidden">
          <FilterSelect
            label="Materie"
            value={SUBJECT_FILTERS.find((option) => option.id === subject)?.label ?? "Toate"}
            options={SUBJECT_FILTERS.map((option) => option.label)}
            onChange={(label) => {
              const next = SUBJECT_FILTERS.find((option) => option.label === label)
              if (next) setSubject(next.id)
            }}
          />
          <FilterSelect
            label="Dificultate"
            value={difficulty}
            options={DIFFICULTY_FILTERS}
            onChange={(value) => setDifficulty(value as DifficultyFilter)}
          />
        </div>

        <div className="mt-8 hidden items-center gap-6 lg:flex">
          <div className="flex items-center gap-3" role="group" aria-label="Materie">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">Materie</span>
            <div className="flex items-center gap-1 rounded-full border border-gray-200 bg-gray-50 p-1">
              {SUBJECT_FILTERS.map((option) => (
                <FilterChip
                  key={option.id}
                  active={subject === option.id}
                  onClick={() => setSubject(option.id)}
                >
                  {option.label}
                </FilterChip>
              ))}
            </div>
          </div>
          <div className="h-8 w-px shrink-0 bg-gray-200" aria-hidden />
          <div className="flex min-w-0 items-center gap-3" role="group" aria-label="Dificultate probleme">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Dificultate
            </span>
            <div className="flex items-center gap-1 rounded-full border border-gray-200 bg-gray-50 p-1">
              {DIFFICULTY_FILTERS.map((option) => (
                <FilterChip
                  key={option}
                  active={difficulty === option}
                  onClick={() => setDifficulty(option)}
                >
                  {option}
                </FilterChip>
              ))}
            </div>
          </div>
        </div>

        {failed ? (
          <p className="mt-10 text-sm text-gray-500">Nu am putut încărca lecțiile și problemele.</p>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-16">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Lecții</h3>
              {payload ? (
                <ItemList items={lessons} emptyLabel="Nicio lecție pentru materia aleasă." />
              ) : (
                <p className="py-4 text-sm text-gray-500">Se încarcă...</p>
              )}
              <Link
                href={lessonsSeeAllHref(subject)}
                className="mt-4 inline-block text-sm font-medium text-[#7C5CFC] underline decoration-[#7C5CFC]/30 underline-offset-2 hover:decoration-[#7C5CFC]"
              >
                Vezi toate
              </Link>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Probleme</h3>
              {payload ? (
                <ItemList items={problems} emptyLabel="Nicio problemă pentru filtrul ales." />
              ) : (
                <p className="py-4 text-sm text-gray-500">Se încarcă...</p>
              )}
              <Link
                href={problemsSeeAllHref(subject)}
                className="mt-4 inline-block text-sm font-medium text-[#7C5CFC] underline decoration-[#7C5CFC]/30 underline-offset-2 hover:decoration-[#7C5CFC]"
              >
                Vezi toate
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
