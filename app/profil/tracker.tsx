"use client"

import Image from "next/image"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { BookMarked, ChevronDown, ChevronRight, Clock3, Trophy } from "lucide-react"
import type { ProfileInsights } from "@/app/api/profile/stats/route"

export type ActivityDay = { activity_date: string; time_minutes: number; problems_solved: number }
const labels = ["Lun", "Mar", "Mie", "Joi", "Vin", "Sâm", "Dum"]
const colors = ["#bca2fa", "#ffcb59", "#c5aafb", "#aa8bf8", "#ffcb59", "#87d5ac", "#c5aafb"]

function duration(minutes: number | null) {
  if (minutes == null) return "—"
  if (minutes < 60) return minutes + " min"
  return Math.floor(minutes / 60) + " h" + (minutes % 60 ? " " + minutes % 60 + " min" : "")
}

export function Tracker({ days, lessons, today, elo, children }: {
  days?: ActivityDay[] | null; lessons?: number | null; today: string; elo?: number; children: (details: ProfileInsights["details"]) => React.ReactNode
}) {
  const lockedSection = useRef<HTMLDivElement>(null)
  const [showUpgrade, setShowUpgrade] = useState(false)
  const [period, setPeriod] = useState("0")
  const [insights, setInsights] = useState<ProfileInsights | null>()
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    fetch("/api/profile/stats", { signal: controller.signal, cache: "no-store" })
      .then(res => res.ok ? res.json() : Promise.reject())
      .then(data => { if (!controller.signal.aborted) setInsights(data) })
      .catch(() => { if (!controller.signal.aborted) setInsights(null) })
    return () => controller.abort()
  }, [retry])

  const monday = Date.parse(today) - ((new Date(today).getUTCDay() + 6) % 7) * 86400000
  function week(offset: number) {
    return labels.map((_, i) => {
      const date = new Date(monday + (i - offset * 7) * 86400000).toISOString().slice(0, 10)
      const day = days?.find(d => d.activity_date === date)
      return day ? day.time_minutes || day.problems_solved * 2 : 0
    })
  }
  const current = week(0)
  const bars = week(Number(period))
  const peak = Math.max(...bars)
  const details = insights?.details ?? null
  const locked = insights?.details === null
  useEffect(() => {
    const section = lockedSection.current
    if (!locked || !section) return
    const mobile = window.matchMedia("(max-width: 947px)")
    let observer: IntersectionObserver
    const observe = () => {
      observer?.disconnect()
      // Wait until the offer fits over the preview, clear of the free ranking card.
      const offset = Math.min(mobile.matches ? 264 : 128, window.innerHeight * 0.75)
      observer = new IntersectionObserver(([entry]) => setShowUpgrade(entry.isIntersecting), {
        rootMargin: "0px 0px -" + offset + "px 0px",
      })
      observer.observe(section)
    }
    observe()
    mobile.addEventListener("change", observe)
    return () => {
      observer.disconnect()
      mobile.removeEventListener("change", observe)
    }
  }, [locked])

  const rows = [
    ["Zile active", details?.active],
    ["Timp estimat", duration(details?.minutes ?? null)],
    ["Itemi parcurși în trasee", details?.items],
    ["Grile rezolvate", details?.questions],
    ["Teste finalizate", details?.tests],
    ["Răspunsuri corecte la teste", details?.accuracy != null ? details.accuracy + "%" : "—"],
  ]

  return <>
    <div className="grid grid-cols-2 gap-3 sm:gap-5">
      {[
        { title: "Lecții", value: lessons ?? "—", hint: "Finalizate", icon: <BookMarked className="size-8 fill-violet-400 text-violet-700 drop-shadow-sm" />, bg: "bg-[#ede5ff]" },
        { title: "Timp de studiu", value: duration(days ? current.reduce((a,b) => a+b, 0) : null), hint: "Estimat săptămâna asta", icon: <Clock3 className="size-8 fill-amber-100 text-amber-500 drop-shadow-sm" />, bg: "bg-[#ffedbe]" },
      ].map(card => <div key={card.title} className={card.bg + " flex flex-col rounded-[1.6rem] p-4 sm:p-6"}>
        <div className="flex items-center justify-between gap-1 text-sm font-semibold sm:text-base">{card.title}{card.icon}</div>
        <strong className="my-2 text-[clamp(1.35rem,6.6vw,2.25rem)] leading-tight tracking-tight">{card.value}</strong>
        <span className="mt-auto text-xs text-zinc-700 sm:text-sm">{card.hint}</span>
      </div>)}
    </div>
    <div className="my-6 flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-lg font-bold tracking-tight">Progresul tău</h2>
      <label className="relative">
        <select aria-label="Perioada graficului" className="appearance-none rounded-full bg-violet-50 py-2 pl-3 pr-8 text-xs font-medium sm:text-sm" value={period} onChange={e => setPeriod(e.target.value)}>
          <option value="0">Săptămâna asta</option>
          <option value="1">Săptămâna trecută</option>
          <option value="2">Acum 2 săptămâni</option>
          <option value="3">Acum 3 săptămâni</option>
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2" />
      </label>
    </div>
    <div className="grid grid-cols-7 gap-2" aria-label="Minute de studiu estimate pe zi">
      {bars.map((minutes, i) => {
        const best = peak > 0 && minutes === peak
        const color = best ? "#7652f6" : colors[i]
        return <div key={i} className="flex h-44 flex-col items-center justify-end gap-1.5 text-xs font-medium sm:h-52 sm:text-sm">
          <span className={best ? "rounded-full bg-[#7652f6] px-2 py-1 text-white" : "text-zinc-600"}>{days ? minutes : "—"}</span>
          <div className="w-full max-w-12 rounded-full motion-safe:transition-[height] motion-safe:duration-500"
            style={{ height: minutes ? (8 + 56 * minutes / peak) + "%" : 5, background: minutes ? 'linear-gradient('+color+'99,'+color+')' : "#eeeaf8" }} />
          {labels[i]}
        </div>
      })}
    </div>
    <p className="mt-3 text-center text-xs text-zinc-500">{days === null ? "Activitatea nu a putut fi încărcată." : "Minute estimate pe zi"}</p>
    <Link href="/profil?edit=1#profile-rank" className="my-6 flex items-center gap-3 rounded-3xl bg-[#efe9ff] p-4 transition-colors hover:bg-violet-100 sm:gap-5">
      <Trophy className="size-10 shrink-0 fill-amber-300 text-amber-500 drop-shadow-sm" />
      <div className="flex-1">
        <strong>{insights?.top != null ? "Top " + insights.top + "% pe PLANCK" : "Rangul tău"}</strong>
        <p className="text-sm text-zinc-700">{elo ?? "—"} ELO · Vezi progresul către următorul rang</p>
      </div>
      <ChevronRight className="size-5 shrink-0" />
    </Link>
    <h2 className="text-lg font-bold">Analiză detaliată</h2>
    <p className="mb-3 text-sm text-zinc-500">Ultimele 30 de zile</p>
    {insights === undefined ? <div className="h-64 animate-pulse rounded-3xl bg-zinc-50" /> :
      insights === null ? <button className="text-sm text-violet-700" onClick={() => { setInsights(undefined); setRetry(n => n+1) }}>Analiza nu s-a încărcat. Încearcă din nou</button> :
      <div ref={lockedSection} className="relative grid items-center">
        <div aria-hidden={!details} className={"col-start-1 row-start-1 min-w-0 space-y-5 " + (!details ? "pointer-events-none select-none blur-[6px]" : "")}>
        <dl className="grid grid-cols-2 gap-3">
          {rows.map(([label, value], i) => <div key={label} className="rounded-2xl border border-zinc-100 p-4">
            <dt className="text-sm text-zinc-600">{label}</dt>
            <dd className="mt-1 text-xl font-bold">{details ? value ?? "—" : [18,"7 h",122,36,9,"84%"][i]}</dd>
          </div>)}
        </dl>
        {children(details)}
        </div>
        {!details && (
          <aside
            aria-label="Analiză Premium"
            aria-hidden={!showUpgrade}
            inert={!showUpgrade}
            className={"pointer-events-none fixed inset-x-3 bottom-[calc(5.25rem+var(--insight-space,0px)+env(safe-area-inset-bottom,0px))] z-[240] mx-auto max-w-6xl burger:inset-x-6 burger:bottom-6 lg:pl-[20.25rem] motion-safe:transition motion-safe:duration-300 " +
              (showUpgrade ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0")}
          >
            <div className={"mx-auto flex max-w-3xl flex-wrap items-center gap-3 rounded-2xl border border-zinc-200 bg-[linear-gradient(180deg,white_45%,transparent),linear-gradient(110deg,#e1e6ff,#ffe9f6,#fff3cb)] p-3 shadow-[0_6px_30px_#271a561a] sm:flex-nowrap sm:gap-4 sm:p-5 " +
              (showUpgrade ? "pointer-events-auto" : "")}>
              <Image src="/profile-premium.webp" width={64} height={59} alt="" className="w-12 shrink-0 sm:w-16" />
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-bold leading-tight sm:text-base">Deblochează analiza cu Premium</h3>
                <p className="mt-1 text-xs text-zinc-600 sm:text-sm">Vezi activitatea din ultimele 13 săptămâni și rezultatele la teste.</p>
              </div>
              <Link href="/pricing" className="w-full rounded-full bg-[linear-gradient(110deg,#8b99ff,#f9a7df,#ffd466)] px-6 py-3 text-center text-sm font-bold shadow-[0_3px_0_#0002] transition hover:brightness-105 sm:w-auto">Treci la Premium</Link>
            </div>
          </aside>
        )}
      </div>}
  </>
}
