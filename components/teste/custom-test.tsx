"use client"

import * as Dialog from "@radix-ui/react-dialog"
import { useState } from "react"
import { ArrowLeft, ChevronRight, Layers, Route, SlidersHorizontal, X } from "lucide-react"
import { useTextProgress } from "@/components/physics-text/use-progress"
import { physicsChapters } from "@/lib/physics-text/catalog"
import { content } from "@/lib/physics-text/content"
import { questionPool, sampleQuestions } from "@/lib/custom-test"

const primary = "mt-5 w-full rounded-2xl bg-[#0074c9] p-3 font-bold text-white disabled:opacity-50"
const secondary = "mt-3 flex w-full items-center gap-3 rounded-2xl border border-neutral-200 p-3 text-left hover:bg-sky-50"
const badge = "size-8 shrink-0 rounded-full bg-sky-50 p-2 text-sky-600"

export function CustomTest({ close }: { close: () => void }) {
  const { progress, ready } = useTextProgress()
  const [config, setConfig] = useState(false)
  const [chapter, setChapter] = useState("")
  const [count, setCount] = useState(10)
  const [questions, setQuestions] = useState<ReturnType<typeof questionPool>>([])
  const [answers, setAnswers] = useState<number[]>([])
  const [choice, setChoice] = useState<number>()
  const pool = questionPool(chapter)
  const studied = progress ? questionPool("", progress) : []
  const current = questions[answers.length]
  const question = current && content[current.id].questions[current.index]
  const score = answers.filter((a, i) => a === content[questions[i].id].questions[questions[i].index].answer).length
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
              <p className="mt-2 text-lg font-semibold">{question.prompt}</p>
              {question.options.map((option, i) => (
                <button key={i} disabled={choice !== undefined} onClick={() => setChoice(i)}
                  className={`${secondary} disabled:hover:bg-inherit ${choice === undefined ? "" : i === question.answer ? "!border-green-600 !bg-green-50" : i === choice ? "!border-red-500 !bg-red-50" : ""}`}>
                  {String.fromCharCode(65 + i)}. {option}
                </button>
              ))}
              {choice !== undefined && <>
                <p className="mt-4 text-sm" role="status"><strong>{choice === question.answer ? "Corect!" : "Răspuns corect – " + question.options[question.answer] + "."}</strong> {question.explanation}</p>
                <button className={primary} onClick={() => { setAnswers([...answers, choice]); setChoice(undefined) }}>
                  {answers.length + 1 === questions.length ? "Vezi rezultatul" : "Continuă"}
                </button>
              </>}
            </div>
          ) : questions.length ? (
            <>
              {score === questions.length ? "Ai răspuns corect la toate întrebările!" : "Recapitulează lecțiile în care ai greșit."}
              {Array.from(new Set(questions.filter((q, i) => answers[i] !== content[q.id].questions[q.index].answer).map(q => q.title)))
                .map(title => <p key={title} className="mt-2 font-semibold">{title}</p>)}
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
              <button className={primary} onClick={() => setQuestions(sampleQuestions(pool, count))}>Începe testul</button>
              <button className="mt-4 flex items-center gap-2" onClick={() => setConfig(false)}><ArrowLeft size={16} />Înapoi</button>
            </>
          ) : (
            <>
              <button disabled={!ready || !studied.length} onClick={() => setQuestions(sampleQuestions(studied, 10))}
                className="mb-4 flex w-full items-center gap-3 rounded-3xl border-2 border-amber-200 p-4 text-left enabled:hover:bg-amber-50">
                <Route className="size-11 shrink-0 rounded-full bg-amber-50 p-3 text-amber-500" />
                <span className="flex-1 text-lg font-semibold">Verifică-ți progresul
                  <span className="block text-sm leading-snug font-normal text-neutral-500">{!ready ? "Se încarcă progresul…" : studied.length ? "Testează-te din lecțiile de fizică parcurse până acum." : "Rezolvă prima grilă dintr-o lecție pentru a activa această opțiune."}</span>
                </span><ChevronRight size={20} />
              </button>
              <button className={secondary} onClick={() => setQuestions(sampleQuestions(questionPool(""), 10))}>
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
