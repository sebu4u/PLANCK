"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { ArrowUpRight, Atom, BookOpen, Braces, ChevronDown, PencilLine, Radical, Search } from "lucide-react"
import { cn } from "@/lib/utils"
import type { HomepagePickerPayload, HomepagePickerSubject } from "@/lib/homepage-picker"

const SUBJECTS = {
  fizica: { label: "Fizică", icon: Atom, color: "bg-teal-50 text-teal-800 border-teal-100" },
  mate: { label: "Matematică", icon: Radical, color: "bg-indigo-50 text-indigo-700 border-indigo-100" },
  info: { label: "Informatică", icon: Braces, color: "bg-rose-50 text-rose-700 border-rose-100" },
}
const TYPES = ["Toate tipurile", "Lecții", "Probleme"]
const LEVELS = ["Dificultate", "Inițiere", "Ușor", "Mediu", "Avansat"]
type SubjectFilter = "toate" | HomepagePickerSubject

function normalize(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim()
}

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

function FilterSelect({ label, value, options, onChange }: {
  label: string
  value: string
  options: string[]
  onChange: (value: string) => void
}) {
  return (
    <label className="relative min-w-0 md:w-44">
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full cursor-pointer appearance-none rounded-full bg-transparent pl-3 pr-7 text-sm text-zinc-700 hover:bg-zinc-50 focus-visible:outline-violet-500 md:pl-5 md:text-base"
      >
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-2 top-1/2 size-4 -translate-y-1/2 text-zinc-500 md:right-4 md:size-5" />
    </label>
  )
}

export function HomepagePickerSection() {
  const [subject, setSubject] = useState<SubjectFilter>("toate")
  const [kind, setKind] = useState(TYPES[0])
  const [difficulty, setDifficulty] = useState(LEVELS[0])
  const [query, setQuery] = useState("")
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(9)

  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 639px)")
    const tablet = window.matchMedia("(max-width: 1023px)")
    const resize = () => setPageSize(mobile.matches ? 4 : tablet.matches ? 6 : 9)
    resize()
    mobile.addEventListener("change", resize)
    tablet.addEventListener("change", resize)
    return () => {
      mobile.removeEventListener("change", resize)
      tablet.removeEventListener("change", resize)
    }
  }, [])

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

  const results = useMemo(() => {
    if (!payload) return []
    const search = normalize(query)
    const matches = (item: HomepagePickerPayload["lessons"][number]) =>
      (subject === "toate" || item.subject === subject) && normalize(item.title).includes(search)

    const lessons = kind === "Probleme" ? [] : payload.lessons.filter(matches)
    const problems = kind === "Lecții" ? [] : payload.problems.filter((item) =>
      matches(item) && (difficulty === LEVELS[0] || difficulty === item.difficulty),
    )

    const mixed = []
    for (let i = 0; i < Math.max(lessons.length, problems.length); i++) {
      if (lessons[i]) mixed.push({ ...lessons[i], difficulty: null })
      if (problems[i]) mixed.push(problems[i])
    }
    return mixed
  }, [payload, query, subject, kind, difficulty])

  const visible = results.slice(0, page * pageSize)

  return (
    <section id="home-picker" className="bg-white py-14 sm:py-16 lg:py-20" aria-labelledby="home-picker-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-12">
        <h2 id="home-picker-heading" className="text-balance text-center text-3xl font-bold leading-tight text-gray-900 sm:text-4xl">
          Alege o lecție sau o problemă
        </h2>

        <div className="mx-auto mt-7 grid max-w-3xl grid-cols-2 items-center rounded-3xl border border-zinc-200 p-1.5 md:flex md:rounded-full md:p-2.5">
          <label className="col-span-2 flex min-w-0 flex-1 items-center gap-2 rounded-full px-3 text-zinc-500 focus-within:ring-2 focus-within:ring-violet-400">
            <Search aria-hidden className="size-5 shrink-0" />
            <input
              type="search"
              aria-label="Caută o lecție sau o problemă"
              placeholder="Caută..."
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setPage(1)
              }}
              className="h-11 w-full min-w-0 bg-transparent text-base text-zinc-900 outline-none"
            />
          </label>
          <FilterSelect label="Tip de material" value={kind} options={TYPES} onChange={(value) => {
            setKind(value)
            if (value !== "Probleme") setDifficulty(LEVELS[0])
            setPage(1)
          }} />
          <FilterSelect label="Dificultate probleme" value={difficulty} options={LEVELS} onChange={(value) => {
            setDifficulty(value)
            if (value !== LEVELS[0]) setKind("Probleme")
            setPage(1)
          }} />
        </div>

        <div role="group" aria-label="Materie" className="my-5 flex flex-wrap items-center justify-center gap-1.5 sm:mb-8 sm:mt-6 sm:gap-2">
          <span className="mr-1 hidden text-sm font-medium text-zinc-600 sm:inline">Materii</span>
          {(Object.keys(SUBJECTS) as HomepagePickerSubject[]).map((id) => {
            const { icon: Icon, label, color } = SUBJECTS[id]
            return (
              <button
                key={id}
                type="button"
                aria-pressed={subject === id}
                onClick={() => {
                  setSubject(subject === id ? "toate" : id)
                  setPage(1)
                }}
                className={cn(
                  "inline-flex min-h-11 items-center gap-1 rounded-full border px-2 text-xs font-medium transition-colors hover:border-current sm:min-h-10 sm:px-3 sm:text-sm",
                  color, subject === id && "ring-2 ring-current ring-offset-1",
                )}
              >
                <Icon aria-hidden className="hidden size-4 min-[375px]:block" />
                {label}
              </button>
            )
          })}
        </div>

        {failed ? (
          <p role="alert" className="text-center text-zinc-600">Nu am putut încărca lecțiile și problemele.</p>
        ) : !payload ? (
          <p role="status" className="text-center text-zinc-500">Se încarcă...</p>
        ) : results.length === 0 ? (
          <div className="py-6 text-center">
            <p role="status">Nu am găsit rezultate pentru selecția ta.</p>
            <button type="button" className="mt-2 p-2 font-medium text-violet-700 hover:underline" onClick={() => {
              setSubject("toate")
              setQuery("")
              setKind(TYPES[0])
              setDifficulty(LEVELS[0])
              setPage(1)
            }}>
              Resetează filtrele
            </button>
          </div>
        ) : (
          <>
            <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
              {visible.map((item) => {
                const { icon: Icon, color } = SUBJECTS[item.subject]
                const TypeIcon = item.difficulty ? PencilLine : BookOpen
                return (
                  <li key={item.href} className="min-w-0">
                    <Link
                      href={item.href}
                      prefetch={false}
                      className="group flex h-full flex-col justify-between gap-3 rounded-2xl border border-zinc-200 bg-white px-4 py-4 shadow-[0_2px_0_#e4e4e7] transition-[transform,box-shadow,border-color] duration-200 hover:border-violet-300 hover:shadow-[0_6px_18px_-6px_#7c5cfc44] focus-visible:outline-violet-500 motion-safe:active:scale-[0.98] motion-safe:md:hover:-translate-y-1 motion-reduce:transition-none sm:px-5"
                    >
                      <span className="flex items-start justify-between gap-3 font-medium leading-snug text-zinc-800 sm:text-lg">
                        <span className="[overflow-wrap:anywhere]">{item.title}</span>
                        <ArrowUpRight aria-hidden className="mt-0.5 size-5 shrink-0 text-zinc-400 transition group-hover:text-violet-600 motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5" />
                      </span>
                      <span className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-[13px]">
                        <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-1 font-medium", color)}>
                          <Icon aria-hidden className="size-3.5" />
                          {item.subjectLabel}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-zinc-600">
                          <TypeIcon aria-hidden className={cn("size-4", item.difficulty ? "text-orange-600" : "text-sky-600")} />
                          {item.difficulty ? `Problemă · ${item.difficulty}` : "Lecție"}
                        </span>
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
            <div className="mt-8 text-center">
              <p role="status" className="text-sm text-zinc-600">
                {results.length === 1 ? "Un rezultat" : `Se afișează ${visible.length} din ${results.length} rezultate`}
              </p>
              {visible.length < results.length && (
                <button
                  type="button"
                  onClick={() => setPage((current) => current + 1)}
                  className="mt-4 min-h-11 rounded-xl border border-sky-300 bg-sky-100 px-5 font-semibold text-sky-800 shadow-[0_3px_0_#7dd3fc] transition hover:bg-sky-200 active:translate-y-0.5 active:shadow-none"
                >
                  Arată mai mult
                </button>
              )}
            </div>
          </>
        )}

        <div className="mt-7 flex flex-wrap justify-center gap-x-6 text-sm font-medium text-violet-700">
          <Link className="py-3 hover:underline" href={lessonsSeeAllHref(subject)}>Toate lecțiile</Link>
          <Link className="py-3 hover:underline" href={problemsSeeAllHref(subject)}>Toate problemele</Link>
        </div>
      </div>
    </section>
  )
}
