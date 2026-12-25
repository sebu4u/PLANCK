"use client"

import { rememberTest } from "@/lib/guest-mode"
import { GuestSave } from "@/components/guest-mode"
import { trackFunnelEvent } from "@/lib/funnel-analytics"

import * as Dialog from "@radix-ui/react-dialog"
import { useState } from "react"
import { ArrowLeft, ChevronRight, Layers, Route, SlidersHorizontal, X } from "lucide-react"
import { useTextProgress } from "@/components/physics-text/use-progress"
import { physicsChapters } from "@/lib/physics-text/catalog"
import { LatexContent } from "@/components/grile/question-card"
import { useCompletedPaths } from "./use-completed-paths"
import { drawProgressTest, progressBank, testGrade, textItems, type TestItem } from "@/lib/progress-test"
import { questionPool, sampleQuestions } from "@/lib/custom-test"

const primary = "mt-5 w-full rounded-2xl bg-[#0074c9] p-3 font-bold text-white disabled:opacity-50"
const secondary = "mt-3 flex w-full items-center gap-3 rounded-2xl border border-neutral-200 p-3 text-left hover:bg-sky-50"
const badge = "size-8 shrink-0 rounded-full bg-sky-50 p-2 text-sky-600"

export function CustomTest({ close }: { close: () => void }) {
  const { progress, ready, scope } = useTextProgress()
  const paths = useCompletedPaths(scope)
  const [checking, setChecking] = useState(false)
  const [config, setConfig] = useState(false)
  const [chapter, setChapter] = useState("")
  const [count, setCount] = useState(10)
  const [questions, setQuestions] = useState<TestItem[]>([])
  const [testType, setTestType] = useState("")
  function startTest(items: TestItem[], type: "progress" | "custom" | "quick") {
    if (items.length) trackFunnelEvent("practice_test_started", { test_type: type, questions: items.length })
    setTestType(type)
    setQuestions(items)
  }
  const [answers, setAnswers] = useState<number[]>([])
  const [choice, setChoice] = useState<number>()
  const pool = questionPool(chapter)
  const bank = progressBank(progress ?? { completed: [], answers: [] }, paths.paths)
  const loaded = ready && paths.loaded
  const unlocked = loaded && bank.completed >= 2 && bank.groups.length > 0
  const hint = !loaded ? "Se încarcă progresul…" :
    unlocked ? "Test din materia parcursă · " + bank.groups.length + " lecții cu grile" :
    paths.error ? "Nu am putut încărca traseele. Apasă pentru a reîncerca." :
    bank.completed < 2 ? bank.completed + "/2 lecții finalizate. Termină două lecții din trasee sau din lecțiile text." :
    "Lecțiile finalizate nu au încă grile disponibile."
  const current = questions[answers.length]
  const question = current
  const score = answers.filter((a, i) => a === questions[i].answer).length
  const heading = question ? `Întrebarea ${answers.length + 1} din ${questions.length}` :
    questions.length ? `${score} din ${questions.length} răspunsuri corecte` :
    config ? "Configurare avansată" : "Creează un test personalizat"

  return (
    <Dialog.Root open onOpenChange={v => { if (!v) close() }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[800] bg-black/40 backdrop-blur-[2px] motion-safe:animate-in motion-safe:fade-in" />
        <Dialog.Content aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-[801] max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-3xl bg-white px-5 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-[#393939] outline-none motion-safe:animate-in motion-safe:slide-in-from-bottom motion-safe:duration-300 burger:inset-auto burger:top-1/2 burger:left-1/2 burger:w-[510px] burger:-translate-x-1/2 burger:-translate-y-1/2 burger:rounded-3xl burger:p-7 burger:animate-none">
          <div className="mx-auto mb-7 h-1 w-12 rounded-full bg-neutral-400 burger:hidden" />
          <Dialog.Close aria-label="Închide" className="absolute top-2 right-3 rounded-full p-2 text-neutral-500 hover:bg-neutral-100"><X size={18} /></Dialog.Close>
          <Dialog.Title className="mb-3 text-[clamp(1.1rem,5.6vw,1.5rem)] leading-tight font-bold" aria-live="polite">{heading}</Dialog.Title>
          {question ? (
            <div key={answers.length}>
              <p className="text-sm text-neutral-500">{current.title}</p>
              {question.description && <LatexContent content={question.description} />}
              {question.image && <img src={question.image} alt="Figura întrebării" className="mx-auto max-h-44 object-contain" />}
              <div className="mt-2 overflow-x-auto text-lg font-semibold"><LatexContent content={question.prompt} /></div>
              {question.options.map((option, i) => (
                <button key={i} disabled={choice !== undefined} onClick={() => setChoice(i)}
                  className={`${secondary} disabled:hover:bg-inherit ${choice === undefined ? "" : i === question.answer ? "!border-green-600 !bg-green-50" : i === choice ? "!border-red-500 !bg-red-50" : ""}`}>
                  {String.fromCharCode(65 + i)}. <span className="min-w-0 overflow-x-auto"><LatexContent content={option} /></span>
                </button>
              ))}
              {choice !== undefined && <>
                <p className="mt-4 text-sm" role="status"><strong>{choice === question.answer ? "Corect!" : "Varianta corectă este " + String.fromCharCode(65 + question.answer) + "."}</strong> {question.explanation}</p>
                <button className={primary} onClick={() => {
                  if (answers.length + 1 === questions.length) {
                    if (scope === "guest") rememberTest(score + Number(choice === question.answer), questions.length)
                    trackFunnelEvent("practice_test_completed", { test_type: testType, questions: questions.length })
                  }
                  setAnswers([...answers, choice])
                  setChoice(undefined)
                }}>
                  {answers.length + 1 === questions.length ? "Vezi rezultatul" : "Continuă"}
                </button>
              </>}
            </div>
          ) : questions.length ? (
            <>
              {checking && <div className="mb-5 rounded-2xl bg-sky-50 p-5 text-center">
                <p className="text-sm font-semibold">Nota ta la acest test</p>
                <p className="my-2 text-4xl font-bold text-sky-800">{testGrade(score, questions.length)} / 10</p>
                <p className="text-sm text-slate-600">1 punct din oficiu și 9 puncte împărțite egal între întrebări.</p>
              </div>}
              {score === questions.length ? "Ai răspuns corect la toate întrebările!" : "Recapitulează lecțiile în care ai greșit."}
              {Array.from(new Set(questions.filter((q, i) => answers[i] !== q.answer).map(q => q.title)))
                .map(title => <p key={title} className="mt-2 font-semibold">{title}</p>)}
              <GuestSave reason="test">Salvează rezultatul</GuestSave>
              <button onClick={close} className={primary}>Încheie testul</button>
            </>
          ) : config ? (
            <>
              <label className="block">Capitol
                <select className={secondary} value={chapter} onChange={e => setChapter(e.target.value)}>
                  <option value="">Toate capitolele</option>
                  {physicsChapters.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
                </select>
              </label>
              <label className="mt-4 block">Număr de întrebări · {Math.min(count, pool.length)}
                <input className="mt-3 w-full" type="range" min={1} max={pool.length} value={Math.min(count, pool.length)} onChange={e => setCount(Number(e.target.value))} />
              </label>
              <button className={primary} onClick={() => startTest(textItems(sampleQuestions(pool, count)), "custom")}>Începe testul</button>
              <button className="mt-4 flex items-center gap-2" onClick={() => setConfig(false)}><ArrowLeft size={16} />Înapoi</button>
            </>
          ) : (
            <>
              <button disabled={!unlocked && !paths.error} onClick={() => {
                if (!unlocked) return paths.retry()
                setChecking(true)
                startTest(drawProgressTest(bank), "progress")
              }}
                className="mb-4 flex w-full items-center gap-3 rounded-3xl border-2 border-amber-200 p-4 text-left enabled:hover:bg-amber-50">
                <Route className="size-11 shrink-0 rounded-full bg-amber-50 p-3 text-amber-500" />
                <span className="flex-1 text-lg font-semibold">Verifică-ți progresul
                  <span className="block text-sm leading-snug font-normal text-neutral-500">{hint}</span>
                </span><ChevronRight size={20} />
              </button>
              <button className={secondary} onClick={() => startTest(textItems(sampleQuestions(questionPool(""), 10)), "quick")}>
                <Layers className={badge} /><span className="flex-1 font-semibold">Verificarea cunoștințelor
                  <span className="block text-sm font-normal text-neutral-500">10 întrebări din toate capitolele de fizică.</span>
                </span><ChevronRight size={18} />
              </button>
              <button className={secondary} onClick={() => setConfig(true)}>
                <SlidersHorizontal className={badge} /><span className="flex-1 font-semibold">Configurare avansată
                  <span className="block text-sm font-normal text-neutral-500">Alege capitolul și numărul de întrebări.</span>
                </span><ChevronRight size={18} />
              </button>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
