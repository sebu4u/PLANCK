"use client"

import Link from "next/link"
import dynamic from "next/dynamic"
import type { HomepagePickerLesson, HomepagePickerPayload } from "@/lib/homepage-picker"
import { slugify } from "@/lib/slug"
import { useEffect, useRef, useState } from "react"
import { ArrowRight, Check, Lightbulb, RotateCcw, Sparkles } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { useRouter } from "next/navigation"
import { trackFunnelEvent } from "@/lib/funnel-analytics"
import {
  course, goals, goalInstructions, grades, labels, PLAN_KEY, planSteps, questions,
  subjects, type CheckPlan, type Subject,
} from "@/lib/bac-check"
import { supabase } from "@/lib/supabaseClient"

const TutoringForm = dynamic(() => import("@/app/comunitate/tutoring-form").then(m => m.TutoringForm))

const primary = "flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#6944e9] px-4 py-3 text-center font-bold text-white shadow-[0_3px_0_#482bb3] hover:bg-[#5932d4] disabled:bg-zinc-100 disabled:text-zinc-500 disabled:shadow-none"
const option = "flex min-h-12 items-center justify-center rounded-xl border px-2 py-2 text-sm font-semibold transition-colors"
const choice = (active: boolean) => option + (active ? " border-violet-500 bg-violet-50 text-violet-800" : " border-zinc-200 bg-white hover:border-violet-400")

export function PlanPreview({ plan, saved = false }: { plan: CheckPlan; saved?: boolean }) {
  const { user, loading } = useAuth()
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "failed">(saved ? "saved" : "idle")
  const [lessons, setLessons] = useState<HomepagePickerLesson[]>([])
  const [showForm, setShowForm] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    fetch("/api/homepage-picker", { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then((catalog: HomepagePickerPayload | null) => {
        if (!catalog || controller.signal.aborted) return
        const id = { fizica: "fizica", matematica: "mate", informatica: "info" }[plan.subject]
        setLessons(catalog.lessons.filter(l => l.subject === id))
      }).catch(() => { /* The full course link remains available. */ })
    return () => controller.abort()
  }, [plan.subject])
  const steps = planSteps(plan).map(step => ({
    ...step, resource: lessons.find(l => step.lesson.test(slugify(l.title))),
  }))
  const score = steps.filter(q => q.correctAnswer).length
  async function save() {
    setStatus("saving")
    try {
      const { error } = await supabase.auth.updateUser({ data: { [PLAN_KEY]: plan } })
      setStatus(error ? "failed" : "saved")
    } catch { setStatus("failed") }
  }

  return <div className="space-y-4">
    <p className="text-sm font-bold text-violet-700">{labels[plan.subject]} · Clasa a {plan.grade}-a · {goals[plan.goal]}</p>
    <h2 className="text-2xl font-black">Planul tău de pregătire</h2>
    <p className="text-sm text-zinc-600"><strong>{score} din {steps.length} răspunsuri corecte.</strong> Rezultatul acoperă doar temele testate și nu estimează nota la BAC.</p>
    <ol className="space-y-2">
      {steps.map((step, i) => <li key={step.topic} className="rounded-2xl bg-[#f7f6fc] p-3 text-sm">
        <p className="font-bold">{i + 1}. {step.topic} <span className="text-xs text-violet-700">· {["Recapitulează", "Încearcă fără indiciu", "Aprofundează"][step.priority]}</span></p>
        <p className="mt-1 text-zinc-600">{step.practice}</p>
        {step.resource && <Link className="mt-1 inline-block text-violet-700 underline" href={step.resource.href}>{step.resource.title}</Link>}
      </li>)}
    </ol>
    <p className="text-sm text-zinc-700">{goalInstructions[plan.goal]}</p>
    {status === "failed" && <p role="alert" className="text-sm text-red-700">Nu am putut salva planul. Verifică dacă browserul permite stocarea datelor și încearcă din nou.</p>}
    {!loading && user && <>
      {status !== "saved" && <button className={primary} onClick={save} disabled={status === "saving"}>Salvează planul în cont</button>}
      <Link href={`/invata/cursuri/${course[plan.subject]}`} className={status === "saved" ? primary : "block text-center text-violet-700"}>Deschide lecțiile de {labels[plan.subject].toLowerCase()} →</Link>
      {plan.subject === "fizica" && <div>
        <button aria-expanded={showForm} className="w-full py-3 text-center text-sm font-semibold text-violet-700" onClick={() => setShowForm(!showForm)}>
          {showForm ? "Închide formularul" : "Cere detalii despre meditații la fizică"}
        </button>
        {showForm && <TutoringForm />}
      </div>}
    </>}
  </div>
}

export function BacCheck({ initialSubject = "fizica", initialPlan = null, fixedSubject = false }: { initialSubject?: Subject; initialPlan?: CheckPlan | null; fixedSubject?: boolean }) {
  const [subject, setSubject] = useState(initialSubject)
  const [answers, setAnswers] = useState<number[]>([])
  const [hints, setHints] = useState<boolean[]>([])
  const [hint, setHint] = useState(false)
  const [answer, setAnswer] = useState<number | null>(null)
  const [checked, setChecked] = useState(false)
  const router = useRouter()
  const { user, loading } = useAuth()
  const [storageError, setStorageError] = useState(false)
  const [plan, setPlan] = useState(initialPlan)
  const box = useRef<HTMLDivElement>(null)
  const started = useRef(false)
  const list = questions[subject]
  const q = list[answers.length]

  function focusCard() {
    box.current?.focus({ preventScroll: true })
    box.current?.scrollIntoView({ block: "start" })
  }
  function reset(next: Subject) {
    setStorageError(false)
    setSubject(next)
    setAnswers([])
    setHints([])
    setHint(false)
    setChecked(false)
    setPlan(null)
    setAnswer(null)
    started.current = false
  }
  function start() {
    if (started.current) return
    started.current = true
    trackFunnelEvent("demo_started", { subject })
  }
  function proceed() {
    if (answer === null) return
    if (!checked) {
      setChecked(true)
      if (!answers.length) trackFunnelEvent("demo_completed", { subject })
      return
    }
    if (answers.length + 1 === list.length) {
      trackFunnelEvent("assessment_completed", { subject })
      if (!user) {
        try {
          sessionStorage.setItem(PLAN_KEY, JSON.stringify({ startedAt: Date.now(), subject, answers: [...answers, answer], hints: [...hints, hint] }))
          router.push("/register?source=evaluare-bac")
        } catch { setStorageError(true) }
        return
      }
    }
    setAnswers([...answers, answer])
    setHints([...hints, hint])
    setAnswer(null)
    setChecked(false)
    setHint(false)
    focusCard()
  }

  return <div id="evaluare" role="region" aria-label="Evaluare rapidă" tabIndex={-1} ref={box}
    className="relative mx-auto w-full max-w-[500px] scroll-mt-24 rounded-[28px] border border-violet-100 bg-white p-5 text-left text-[#201e38] shadow-[0_24px_70px_-20px_#5031aa45,0_4px_12px_#39226b08] outline-violet-400 sm:p-8">
    {plan ? <PlanPreview plan={plan} saved={plan === initialPlan} /> : q ? <>
      {!fixedSubject && !answers.length && !checked && <div className="mb-6 flex rounded-2xl bg-zinc-100 p-1">
        {subjects.map(s => <button key={s} aria-pressed={subject === s} onClick={() => {
          if (s !== subject) reset(s)
          trackFunnelEvent("subject_selected", { subject: s })
        }} className={`min-h-10 flex-1 rounded-xl px-1 text-xs font-bold sm:text-sm ${subject === s ? "bg-white text-violet-700 shadow-sm" : "text-zinc-600"}`}>{labels[s]}</button>)}
      </div>}
      <div className="mb-4 flex items-center justify-between text-xs font-bold text-violet-700">
        <span>{q.topic}</span><span>{answers.length + 1} / {list.length}</span>
      </div>
      <div className="mb-5 flex gap-1" aria-hidden>{list.map((item, i) => <span key={item.topic} className={`h-1 flex-1 rounded-full ${i <= answers.length ? "bg-violet-500" : "bg-violet-100"}`} />)}</div>
      <h2 aria-live="polite" className="whitespace-pre-line text-lg font-bold leading-snug sm:text-xl">{q.prompt}</h2>
      <div className="my-5 grid grid-cols-2 gap-2.5">
        {q.options.map((value, i) => <button key={i} disabled={checked} aria-pressed={answer === i}
          onClick={() => { start(); setAnswer(i) }}
          className={checked && i === q.correct ? option + " border-emerald-500 bg-emerald-50 text-emerald-800" : checked && answer === i ? option + " border-red-400 bg-red-50 text-red-800" : choice(answer === i)}>
          <span className="mr-2 opacity-60">{String.fromCharCode(65 + i)}.</span>{value}
        </button>)}
      </div>
      <div aria-live="polite">
        {checked ? <div className="mb-4 text-sm leading-relaxed">
          <strong>{answer === q.correct ? "Corect!" : "Răspuns corect: " + q.options[q.correct] + "."}</strong> {q.explanation}
        </div> : hint ? <p className="mb-4 rounded-xl bg-violet-50 p-3 text-sm"><Sparkles className="mr-1 inline size-4" /> {q.hint}</p> :
          <button onClick={() => { start(); setHint(true) }} className="mb-4 flex min-h-9 items-center gap-2 text-sm font-semibold text-violet-700"><Lightbulb size={17} /> Am nevoie de un indiciu</button>}
      </div>
      <button className={primary} disabled={answer === null || loading} onClick={proceed}>
        {!checked ? "Verifică răspunsul" : answers.length + 1 === list.length ? "Continuă spre planul tău" : "Următoarea întrebare"}
        {checked ? <ArrowRight size={17}/> : <Check size={17}/>}
      </button>
      {storageError && <p role="alert" className="mt-4 text-red-700">Permite stocarea datelor în browser ca să poți continua.</p>}
    </> : <CheckPreferences subject={subject} onContinue={(grade, goal) => {
      setPlan({ subject, answers, hints, grade, goal })
      trackFunnelEvent("plan_preview_viewed", { subject, goal })
      focusCard()
    }}/>}
    {(answers.length > 0 || checked || plan) && <button className="mx-auto mt-5 flex items-center gap-2 text-sm text-zinc-600" onClick={() => { reset(subject); focusCard() }}>
      <RotateCcw size={14} /> Reia evaluarea
    </button>}
  </div>
}

export function CheckPreferences({ subject, previous, onContinue }: {
  subject: Subject
  previous?: CheckPlan | null
  onContinue: (grade: CheckPlan["grade"], goal: CheckPlan["goal"]) => void
}) {
  const [grade, setGrade] = useState<CheckPlan["grade"] | null>(previous?.grade ?? null)
  const [goal, setGoal] = useState<CheckPlan["goal"]>(previous?.goal ?? "bac")
  return (
    <div className="mx-auto w-full max-w-[500px] space-y-5">
      <p className="text-sm font-bold text-violet-700">{labels[subject]} · Ai terminat evaluarea!</p>
      <h2 className="text-xl font-bold">În ce clasă ești?</h2>
      <div className="grid grid-cols-4 gap-2">{grades.map(g => <button key={g} aria-pressed={grade === g} className={choice(grade === g)} onClick={() => setGrade(g)}>a {g}-a</button>)}</div>
      <h2 className="text-xl font-bold">Pentru ce te pregătești?</h2>
      <div className="grid grid-cols-2 gap-2">{(Object.keys(goals) as CheckPlan["goal"][]).map(g =>
        <button key={g} aria-pressed={goal === g} className={choice(goal === g)} onClick={() => setGoal(g)}>{goals[g]}</button>)}</div>
      <button disabled={!grade} className={primary} onClick={() => grade && onContinue(grade, goal)}>
        Vezi rezultatul și planul <ArrowRight size={17}/>
      </button>
    </div>
  )
}
