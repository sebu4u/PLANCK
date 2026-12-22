"use client"

import Image from "next/image"
import Link from "next/link"
import { useRef, useState, type UIEvent } from "react"
import { ArrowLeft, ChevronDown, ChevronRight, ClipboardCheck, FileText, Search, SearchX } from "lucide-react"
import type { BacSubjectSummary, BacYearGroup } from "@/lib/supabase-bac"
import { BacSidebar, getProfile, paperTitle } from "./bac-sidebar"
import { BacPdfViewer } from "./bac-pdf-viewer"

const profiles = ["Real și vocațional", "Tehnologic"]

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()
}

export function BacSimulationsClient({ yearGroups }: { yearGroups: BacYearGroup[] }) {
  const [query, setQuery] = useState("")
  const [year, setYear] = useState("")
  const [profile, setProfile] = useState("")
  const [selection, setSelection] = useState<{ paper: BacSubjectSummary, barem: boolean } | null>(null)
  const [compact, setCompact] = useState(false)
  const lastScroll = useRef(0)

  function handleCatalogScroll({ currentTarget }: UIEvent<HTMLDivElement>) {
    const top = Math.max(0, Math.min(currentTarget.scrollTop, currentTarget.scrollHeight - currentTarget.clientHeight))
    const delta = top - lastScroll.current
    if (top > 0 && Math.abs(delta) < 6) return
    lastScroll.current = top
    const shrink = top > 24 && delta > 0
    if (shrink !== compact) setCompact(shrink)
  }

  const words = normalize(query).split(" ")
  const results = yearGroups
    .filter(group => !year || String(group.year) === year)
    .map(group => ({
      ...group,
      subjects: group.subjects.filter(subject => {
        const text = normalize([group.year, subject.name, getProfile(subject.name), subject.source || subject.barem_url ? "barem" : ""].join(" "))
        return (!profile || getProfile(subject.name) === profile) && words.every(word => text.includes(word))
      }),
    }))
    .filter(group => group.subjects.length)

  function reset() {
    setQuery("")
    setYear("")
    setProfile("")
  }

  return (
    <main className="mx-auto grid h-[calc(100dvh-4rem)] max-w-[1480px] grid-rows-[minmax(0,1fr)] burger:grid-cols-[270px_minmax(0,1fr)]">
      {yearGroups.length > 0 && <BacSidebar compact={compact || !!selection} groups={yearGroups} current={selection?.paper}
        onSelect={paper => setSelection({ paper, barem: false })} />}
      <div className="relative min-w-0 burger:col-start-2">
      <div onScroll={handleCatalogScroll} hidden={!!selection} className="h-full overflow-y-auto">
      <div className="mx-auto max-w-5xl px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-4 burger:px-8 burger:pt-8 burger:pb-16">
          <Link href="/teste" className="mb-4 hidden burger:inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-[#0074c9]">
            <ArrowLeft size={17} /> Centru de teste
          </Link>
          <header className="relative isolate overflow-hidden rounded-3xl bg-[#fff6df] px-5 py-6 pr-28 sm:px-8 sm:py-8 sm:pr-48">
            <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">Subiecte BAC la fizică</h1>
            <p className="mt-2 text-sm leading-relaxed text-[#665637] sm:text-base">Alege o variantă și verifică-ți rezolvarea cu baremul.</p>
            <div className="absolute -right-7 top-1/2 -z-10 size-32 -translate-y-1/2 rounded-full bg-[#ffe59d] sm:-right-3 sm:size-52" />
            <Image src="/images/lessons/chapters/cinematica.webp" alt="" width={168} height={168}
              className="absolute right-0 top-1/2 w-28 -translate-y-1/2 mix-blend-multiply sm:right-4 sm:w-40" />
          </header>

          <div role="search" aria-label="Filtre pentru subiecte" className="mt-5 grid grid-cols-[2fr_3fr] gap-2 sm:grid-cols-[1fr_150px_205px] sm:gap-3">
            <label className="col-span-2 flex h-12 items-center gap-3 rounded-2xl border border-gray-200 bg-gray-50 px-4 focus-within:ring-2 focus-within:ring-[#0074c9] sm:col-span-1">
              <Search size={19} className="shrink-0 text-gray-500" />
              <input type="search" aria-label="Caută subiecte" placeholder="Caută o sesiune sau o variantă" value={query}
                onChange={event => setQuery(event.target.value)} className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-gray-500 sm:text-sm" />
            </label>
            {[
              { label: "Toți anii", options: yearGroups.map(group => String(group.year)), value: year, update: setYear },
              { label: "Toate profilurile", options: profiles, value: profile, update: setProfile },
            ].map(filter => (
              <label key={filter.label} className="relative">
                <select aria-label={filter.label} value={filter.value} onChange={event => filter.update(event.target.value)}
                  className="h-12 w-full cursor-pointer appearance-none truncate rounded-2xl border border-gray-200 bg-white pl-3 pr-8 text-sm font-semibold focus:ring-2 focus:ring-[#0074c9]">
                  <option value="">{filter.label}</option>
                  {filter.options.map(option => <option key={option}>{option}</option>)}
                </select>
                <ChevronDown size={16} className="pointer-events-none absolute right-3 top-4" />
              </label>
            ))}
          </div>
          {(query || year || profile) && (
            <div className="mt-3 flex justify-between text-sm">
              <span role="status">{results.reduce((total, group) => total + group.subjects.length, 0)} în total</span>
              <button onClick={reset} className="font-semibold text-[#0074c9] hover:underline">Șterge filtrele</button>
            </div>
          )}

          {!results.length && (
            <div className="py-16 text-center">
              <SearchX className="mx-auto mb-3 text-gray-400" size={36} />
              <p className="font-semibold">{yearGroups.length ? "Nu am găsit subiecte pentru filtrele alese." : "Momentan nu sunt subiecte disponibile."}</p>
            </div>
          )}
          {results.map(group => (
            <section key={group.year} className="mt-7">
              <h2 className="mb-3 flex items-center gap-3 text-2xl font-bold">
                {group.year}
                <span className="text-sm font-medium text-gray-500">{group.subjects.length === 1 ? "1 rezultat" : group.subjects.length + " rezultate"}</span>
              </h2>
              <div className="grid gap-3 md:grid-cols-2 burger:grid-cols-1 xl:grid-cols-2">
                {group.subjects.map(paper => {
                  const track = getProfile(paper.name)
                  const title = paperTitle(paper.name)
                  return (
                    <article key={paper.id} className="flex items-center gap-2 rounded-2xl border border-b-[3px] border-gray-200 bg-white pr-3 transition hover:border-blue-200">
                      <button onClick={() => setSelection({ paper, barem: false })} aria-label={`Deschide subiectul ${paper.year} · ${paper.name}`}
                        className="flex min-h-24 min-w-0 flex-1 items-center gap-3 rounded-xl py-4 pl-3 text-left hover:text-[#0074c9] sm:pl-4">
                        <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${track === "Tehnologic" ? "bg-violet-50 text-violet-600" : "bg-[#e8f4ff] text-[#0074c9]"}`}>
                          <FileText size={21} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs font-medium text-gray-500">{track || "Fizică"}</span>
                          <span className="mt-1 block break-words text-sm font-bold sm:text-base">{title}</span>
                        </span>
                        <ChevronRight className="ml-auto hidden shrink-0 text-gray-400 sm:block" size={17} />
                      </button>
                      {(paper.source || paper.barem_url) && (
                        <button onClick={() => setSelection({ paper, barem: true })} aria-label={`Barem ${paper.year} · ${paper.name}`}
                          className="flex min-h-11 items-center gap-1.5 rounded-xl bg-[#edf7ff] px-3 text-sm font-semibold text-[#0068b4] transition hover:bg-blue-100">
                          <ClipboardCheck size={16} /> Barem
                        </button>
                      )}
                    </article>
                  )
                })}
              </div>
            </section>
          ))}
      </div>
      </div>
      {selection && <BacPdfViewer key={selection.paper.id} paper={selection.paper} startWithBarem={selection.barem} onClose={() => setSelection(null)} />}
      </div>
    </main>
  )
}
