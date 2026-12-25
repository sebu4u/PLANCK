"use client"

import { promptGuest } from "@/lib/guest-mode"
import { useEffect, useState } from "react"
import { addDays, addMonths, endOfMonth, format, startOfMonth, startOfWeek } from "date-fns"
import { ro } from "date-fns/locale"
import { Check, ChevronDown, ChevronLeft, ChevronRight, Crown } from "lucide-react"
import Link from "next/link"
import { useAuth } from "@/components/auth-provider"
import { createClient } from "@/lib/supabase/client"
import { normalizeSubscriptionPlan } from "@/lib/subscription-plan"

type Session = { id: string; title: string; starts_at: string; duration_minutes: number; test_id: string | null }
const zone = "Europe/Bucharest"
const localDay = (date: Date) => date.toLocaleDateString("sv-SE", { timeZone: zone })
const day = (date: Date) => format(date, "yyyy-MM-dd")
const start = (s: Session) => Date.parse(s.starts_at)
const dateOf = (s: Session) => localDay(new Date(s.starts_at))
const week = (d: Date) => startOfWeek(d, { weekStartsOn: 1 })

export function SimulationCalendar() {
  const { user, subscriptionPlan, loading } = useAuth()
  const premium = normalizeSubscriptionPlan(subscriptionPlan) === "premium"
  const [sessions, setSessions] = useState<Session[] | null>(null)
  const [joined, setJoined] = useState<string[]>([])
  const [pending, setPending] = useState("")
  const [error, setError] = useState("")
  const [retry, setRetry] = useState(0)
  const [expanded, setExpanded] = useState(false)
  const [now, setNow] = useState(0)
  const [filterDay, setFilterDay] = useState(false)
  const [selected, select] = useState<Date | null>(null)
  const uid = user?.id

  useEffect(() => {
    if (loading) return
    let active = true
    setNow(Date.now())
    setError("")
    setJoined([])
    setSessions(null)
    const db = createClient()
    async function load() {
      const [calendar, registrations] = await Promise.all([
        db.from("test_simulations").select("id,title,starts_at,duration_minutes,test_id")
          .gte("starts_at", new Date(Date.now() - 86400000).toISOString()).order("starts_at"),
        uid ? db.from("test_simulation_registrations").select("simulation_id").eq("user_id", uid) : null,
      ])
      if (!active) return
      if (calendar.error?.code === "PGRST205" || registrations?.error?.code === "PGRST205") {
        setError("Programul simulărilor nu este disponibil încă.")
        return
      }
      if (calendar.error || registrations?.error) throw new Error()
      setSessions(calendar.data)
      setJoined(registrations?.data.map(r => r.simulation_id) ?? [])
    }
    void load().catch(() => { if (active) setError("Calendarul nu a putut fi încărcat.") })
    return () => { active = false }
  }, [uid, loading, retry])

  useEffect(() => {
    if (!now) return
    const next = sessions?.flatMap(s => [start(s), start(s) + s.duration_minutes * 60000])
      .filter(time => time > now) ?? []
    const update = () => setNow(Date.now())
    const timer = setTimeout(update, Math.min(3600000, Math.min(...next) - Date.now() + 50))
    window.addEventListener("focus", update)
    return () => { clearTimeout(timer); window.removeEventListener("focus", update) }
  }, [sessions, now])

  async function enroll(id: string) {
    setPending(id)
    setError("")
    try {
      const { error } = await createClient().from("test_simulation_registrations").insert({ simulation_id: id })
      if (error && error.code !== "23505") throw error
      setJoined(old => [...old, id])
    } catch {
      setError("Înscriere nereușită. Verifică dacă ai Premium și dacă înscrierile sunt încă deschise.")
    } finally { setPending(""); setNow(Date.now()) }
  }

  if (!now) return <div className="h-64 animate-pulse rounded-3xl bg-[#f3f4f8]" />
  const today = localDay(new Date(now))
  const focus = selected ?? new Date(today + "T12:00:00")
  const first = week(expanded ? startOfMonth(focus) : focus)
  const count = expanded ? Math.round((+week(endOfMonth(focus)) - +first) / 604800000) * 7 + 7 : 7
  const upcoming = (sessions ?? []).filter(s => start(s) + s.duration_minutes * 60000 > now)
  const chosen = filterDay ? upcoming.filter(s => dateOf(s) === day(focus)) : []
  const entries = chosen.length ? chosen : upcoming
  function move(n: number) {
    setFilterDay(false)
    select(expanded ? addMonths(focus, n) : addDays(focus, 7 * n))
  }

  return (
    <section className="rounded-3xl bg-[#f3f4f8] p-4 burger:p-6">
      <button className="flex w-full items-center justify-between text-left" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        <span><span className="block text-xl font-bold">Calendar</span>
          <span className="text-sm text-neutral-600">Simulări PLANCK · ora României</span></span>
        <ChevronDown className={expanded ? "rotate-180" : ""} />
      </button>
      <div className="my-2 flex items-center justify-between font-bold">
        <button className="p-2" aria-label={expanded ? "Luna precedentă" : "Săptămâna precedentă"} onClick={() => move(-1)}><ChevronLeft size={20} /></button>
        <button onClick={() => { select(null); setFilterDay(false) }} aria-label="Revino la azi">{format(focus, "MMMM yyyy", { locale: ro })}</button>
        <button className="p-2" aria-label={expanded ? "Luna următoare" : "Săptămâna următoare"} onClick={() => move(1)}><ChevronRight size={20} /></button>
      </div>
      <div className="grid grid-cols-7 gap-y-2 text-center">
        {Array.from("LMMJVSD", (letter, i) => <span className="text-sm text-neutral-500" key={i}>{letter}</span>)}
        {Array.from({ length: count }, (_, i) => {
          const d = addDays(first, i)
          const marked = upcoming.some(s => dateOf(s) === day(d))
          return <button key={day(d)} aria-pressed={day(d) === day(focus)} onClick={() => { select(d); setFilterDay(true) }}
            aria-label={format(d, "d MMMM yyyy", { locale: ro }) + (marked ? ", simulare" : "")}
            className={`relative h-12 rounded-xl pb-1 text-xl font-semibold hover:bg-amber-50 aria-pressed:bg-[#ffe58b] aria-pressed:text-amber-800 ${expanded && d.getMonth() !== focus.getMonth() ? "text-neutral-400" : ""}`}>
            {d.getDate()}
            {(marked || day(d) === today) && <span className={`absolute bottom-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full ${marked ? "bg-blue-600" : "bg-amber-700"}`} />}
          </button>
        })}
      </div>
      <div className="mt-4 border-t border-slate-200 pt-4 text-sm" aria-live="polite">
        {error && <p className="text-red-700">{error} <button className="underline" onClick={() => setRetry(retry + 1)}>Reîncearcă</button></p>}
        {!sessions && !error && "Se încarcă simulările…"}
        {sessions && !upcoming.length && "Momentan nu sunt simulări programate."}
        {entries.length > 0 && <>
          <div className="flex items-center justify-between font-bold">
            {chosen.length ? "Simulări în această zi" : "Simulări programate"}
            {chosen.length > 0 && <button className="text-blue-700" onClick={() => setFilterDay(false)}>Vezi toate</button>}
          </div>
          {entries.map(s => (
            <article key={s.id} className="mt-3 rounded-2xl bg-white p-3">
              <button onClick={() => select(new Date(dateOf(s) + "T12:00:00"))} className="block text-left">
                <strong className="block text-base">{s.title}</strong>
                {new Date(s.starts_at).toLocaleString("ro-RO", { timeZone: zone, day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })} · {s.duration_minutes} min
              </button>
              <div className="mt-2 font-semibold text-blue-800">
                {joined.includes(s.id) ? start(s) <= now && s.test_id ? <Link href={`/teste/${s.test_id}`}>Începe simularea →</Link> :
                  <span className="flex items-center gap-1 text-emerald-700"><Check size={16} />Înscriere confirmată</span>
                  : start(s) <= now ? "Înscrieri închise" : !uid ? <button onClick={() => promptGuest("account")}>Autentifică-te pentru înscriere · Premium</button>
                  : !premium ? <Link href="/abonament" className="flex items-center gap-2"><Crown size={16} />Deblochează înscrierea cu Premium</Link>
                  : <button disabled={!!pending} onClick={() => enroll(s.id)} className="rounded-xl bg-blue-700 px-4 py-2 text-white">{pending === s.id ? "Se înscrie…" : "Înscrie-mă"}</button>}
              </div>
            </article>
          ))}
        </>}
      </div>
    </section>
  )
}
