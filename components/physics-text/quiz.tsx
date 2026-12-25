"use client"

import { GuestSave } from "@/components/guest-mode"
import { capturePosthogEvent } from "@/lib/posthog-client"
import { remember } from "@/lib/guest-mode"
import { trackFunnelEvent } from "@/lib/funnel-analytics"
import { chapterFor } from "@/lib/physics-text/catalog"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { ArrowRight, Check, RotateCcw, X } from "lucide-react"
import type { LessonId } from "@/lib/physics-text/catalog"
import type { Question } from "@/lib/physics-text/content"
import { useTextProgress } from "./use-progress"

type Props = {
  slug: LessonId
  originalId?: string
  questions: [Question, Question, Question]
  nextHref: string
  nextLabel: string
}

const primary = "inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#6239d7] px-5 py-3 text-center font-bold text-white transition-colors hover:bg-[#5026ba] disabled:opacity-60"

export function TextQuiz(props: Props) {
  const state = useTextProgress()
  useEffect(() => {
    trackFunnelEvent("lesson_started", { format: "text", lesson: props.slug, chapter: chapterFor(props.slug)?.id })
  }, [props.slug])
  useEffect(() => {
    if (state.ready && state.scope === "guest") capturePosthogEvent("guest_lesson_started", { format: "text", lesson: props.slug })
  }, [state.ready, state.scope, props.slug])
  return <Attempt key={props.slug} {...props} {...state} />
}

function Attempt({ slug, originalId, questions, nextHref, nextLabel, progress, ready, scope, record, warning }:
  Props & ReturnType<typeof useTextProgress>) {
  const [index, setIndex] = useState(0)
  const [review, setReview] = useState(false)
  const [selected, setSelected] = useState<number>()
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [summary, setSummary] = useState(false)
  const root = useRef<HTMLElement>(null)
  const rows = progress?.answers.filter(a => a.lesson_slug === slug) ?? []
  const score = rows.filter(a => a.correct).length
  const current = questions[index]
  const correct = selected === current.answer
  const mistakes = rows.filter(a => !a.correct)

  useEffect(() => {
    function openReview() {
      const n = Number(new URLSearchParams(location.search).get("intrebare"))
      if (location.hash === "#test") root.current?.scrollIntoView({ block: "start" })
      if (![1, 2, 3].includes(n)) return
      setIndex(n - 1)
      setReview(true)
      setSelected(undefined)
      setSubmitted(false)
      setSummary(false)
    }
    openReview()
    window.addEventListener("popstate", openReview)
    return () => window.removeEventListener("popstate", openReview)
  }, [slug])

  const restored = useRef(false)
  useEffect(() => {
    if (restored.current || !ready || scope !== "guest" || location.hash !== "#test" ||
      new URLSearchParams(location.search).has("intrebare")) return
    restored.current = true
    const next = questions.findIndex((_, i) => !rows.some(row => row.question === i))
    if (next === -1) setSummary(true)
    else setIndex(next)
  }, [ready, scope, questions, rows])

  function go(to: number, single = false) {
    setIndex(to)
    setSelected(undefined)
    setSubmitted(false)
    setSummary(false)
    setReview(single)
    root.current?.focus({ preventScroll: true })
    root.current?.scrollIntoView({ block: "start" })
  }

  async function check() {
    if (selected === undefined || saving || submitted) return
    setSubmitted(true)
    setSaving(true)
    try {
      const details = { format: "text", lesson: slug, chapter: chapterFor(slug)?.id }
      trackFunnelEvent("text_quiz_answered", { ...details, review, correct, item_index: index + 1 })
      if (rows.length === 2 && !rows.some(row => row.question === index)) {
        if (scope === "guest") {
          capturePosthogEvent("guest_lesson_completed", details)
          if (originalId) remember("lessons", originalId)
        }
        trackFunnelEvent("lesson_completed", { ...details, items: 3 })
      }
      await record({ lesson_slug: slug, question: index, choice: selected, correct, answered_at: new Date().toISOString() }, originalId)
    } finally { setSaving(false) }
  }

  return (
    <section id="test" ref={root} tabIndex={-1} aria-label="Test de verificare"
      className="mt-6 scroll-mt-24 rounded-3xl border border-violet-100 bg-white p-5 outline-none sm:p-8">
      <div className="mb-5 flex items-center justify-between gap-2 text-sm font-bold text-violet-800">
        <h2>{review ? "Recapitulare" : "Verifică ce ai învățat"}</h2>
        <span>{summary ? score + " din 3 corecte" : "Întrebarea " + (index + 1) + "/3"}</span>
      </div>
      {summary ? (
        <div aria-live="polite">
          <h3 className="text-xl font-bold">{score === 3 ? "Ai răspuns corect la toate întrebările!" : "Ai terminat lecția!"}</h3>
          <GuestSave reason="lesson">{mistakes.length ? "Salvează progresul și greșelile" : "Salvează rezultatul în cont"}</GuestSave>
          {mistakes.length > 0 && (
            <>
              <p className="mt-2 text-slate-600">{scope === "guest" ? "Mai încearcă întrebările greșite." :
                "Întrebările greșite te așteaptă și la Recapitulare pe dashboard."}</p>
              {mistakes.map(a => <button key={a.question} type="button" className="mt-3 flex items-center gap-3 text-left font-semibold text-violet-800"
                onClick={() => go(a.question, true)}><RotateCcw className="size-4 shrink-0" />{questions[a.question].prompt}</button>)}
            </>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <Link href={nextHref} className={primary}>{nextLabel}<ArrowRight size={18} /></Link>
            <button type="button" onClick={() => go(0)} className="py-2 font-semibold">Reia testul</button>
          </div>
        </div>
      ) : (
        <>
          <fieldset disabled={submitted} className="min-w-0">
            <legend className="mb-4 text-lg font-bold leading-snug">{current.prompt}</legend>
            {current.options.map((option, i) => {
              const active = selected === i
              const hit = submitted && i === current.answer
              const miss = submitted && active && !correct
              const style = hit ? "border-emerald-500 bg-emerald-50 text-emerald-900" :
                miss ? "border-rose-400 bg-rose-50 text-rose-900" :
                active ? "border-violet-600 bg-violet-50 text-violet-900" : "border-slate-200"
              return <label key={i} className={"mb-2 flex min-h-12 items-center gap-3 rounded-2xl border-2 px-4 py-3 font-medium focus-within:ring-2 focus-within:ring-violet-400 " + style + (submitted ? "" : " cursor-pointer")}>
                <input type="radio" name={slug} className="sr-only" checked={active} onChange={() => setSelected(i)} />
                <span className="text-sm font-bold">{String.fromCharCode(65 + i)}</span>{option}
                {hit && <Check className="ml-auto size-5 shrink-0" />}{miss && <X className="ml-auto size-5 shrink-0" />}
              </label>
            })}
          </fieldset>
          <div aria-live="polite">
            {submitted && <p className="my-4 leading-relaxed">
              <strong className={correct ? "text-emerald-700" : "text-rose-700"}>{correct ? "Corect! " : "Răspuns corect — " + current.options[current.answer] + ". "}</strong>
              {current.explanation}
            </p>}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            {!submitted && !review && index === 0 && rows.length > 0 && rows.length < 3 && rows.some(a => a.question === 0) && (
              <button type="button" className="font-semibold text-violet-800" onClick={() => go(questions.findIndex((_, i) => !rows.some(a => a.question === i)))}>
                Continuă testul de unde ai rămas
              </button>
            )}
            {!submitted ? <button className={primary + " w-full"} type="button" disabled={selected === undefined || !ready} onClick={check}>Verifică răspunsul</button>
              : review ? <>
                {!correct && <button className={primary} disabled={saving} onClick={() => go(index, true)}>Mai încearcă</button>}
                {correct && rows.length === 3 && <button className={primary} disabled={saving} onClick={() => setSummary(true)}>Vezi rezultatul</button>}
                {scope !== "guest" && <Link className="py-2 font-bold text-violet-800" href="/dashboard?tab=recapitulare">Înapoi la recapitulare</Link>}
                <button className="py-2 font-semibold" onClick={() => go(0)} disabled={saving}>Testul complet</button>
              </> : <button className={primary + " w-full"} type="button" disabled={saving}
                onClick={() => {
                  if (index < 2) go(index + 1)
                  else {
                    setSummary(true)
                    root.current?.scrollIntoView({ block: "start" })
                  }
                }}>
                {index === 2 ? "Vezi rezultatul" : "Următoarea întrebare"} <ArrowRight size={18} />
              </button>}
          </div>
        </>
      )}
      {warning && <p className="mt-3 text-sm text-slate-600" role="status">{warning}</p>}
    </section>
  )
}
