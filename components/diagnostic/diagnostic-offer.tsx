"use client"

import { trackFunnelEvent } from "@/lib/funnel-analytics"

import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowLeft, BookOpen, ClipboardCheck, LayoutDashboard, Sparkles } from "lucide-react"
import styles from "./diagnostic-offer.module.css"

type OfferProps = {
  week?: string[]
  count?: number
  classYear?: number | null
  description?: string
}

export function DiagnosticOffer({ week, count, classYear, description }: OfferProps) {
  useEffect(() => { trackFunnelEvent("diagnostic_offered") }, [])
  const skip = () => trackFunnelEvent("diagnostic_skipped")
  const [start, setStart] = useState(true)
  const subject = classYear ? `Fizică · Clasa a ${classYear}-a` : count ? "Fizică · BAC" : "Fizică"

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link onClick={skip} href="/dashboard" aria-label="Mergi la dashboard"><ArrowLeft size={22} /></Link>
        <Link onClick={skip} href="/dashboard">Sari peste test</Link>
      </header>
      <h1>Vrei să dai testul inițial de fizică?</h1>
      <span className={styles.badge}>
        <BookOpen size={16} /> {subject}{count && ` · ${count} întrebări`} · ~20 min
      </span>
      <p className={styles.intro}>
        Află de la ce notă pornești și ce capitole merită să repeți mai întâi.
        Folosim răspunsurile tale ca să îți adaptăm planul de studiu.
      </p>
      <div className={styles.panel}>
        <section>
          <h2>Ce vei parcurge</h2>
          <p>{description ?? "Alegi între materia de la clasă și programa de BAC, apoi începi testul."}</p>
          {week && (
            <details>
              <summary>Prima ta săptămână de studiu</summary>
              <ol>
                {week.map((task, day) => <li key={day}>{task}</li>)}
              </ol>
            </details>
          )}
        </section>
        <div role="radiogroup" aria-labelledby="diagnostic-choice">
          <h2 id="diagnostic-choice">Cum vrei să continui?</h2>
          <label>
            <input type="radio" name="diagnostic" checked={start} onChange={() => setStart(true)} />
            <strong>Dau testul acum</strong>
            <span><Sparkles size={14} fill="currentColor" /> Recomandat</span>
            <small>Primesc o notă estimativă și un plan pe capitole.</small>
            <ClipboardCheck aria-hidden="true" />
          </label>
          <label>
            <input type="radio" name="diagnostic" checked={!start} onChange={() => setStart(false)} />
            <strong>Nu acum</strong>
            <small>Pot începe testul mai târziu din dashboard.</small>
            <LayoutDashboard aria-hidden="true" />
          </label>
        </div>
      </div>
      <div className={styles.footer}>
        <Link onClick={start ? undefined : skip} href={start ? "/test-initial?start=1" : "/dashboard"}>
          {start ? "Începe testul" : "Mergi la dashboard"}
        </Link>
      </div>
    </div>
  )
}
