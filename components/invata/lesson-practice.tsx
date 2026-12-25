"use client"

import { promptGuest } from "@/lib/guest-mode"
import { useAuth } from "@/components/auth-provider"
import { trackFunnelEvent } from "@/lib/funnel-analytics"

import { useEffect, useId, useRef, useState } from "react"
import Link from "next/link"
import { Dumbbell, Loader2, Lock, X } from "lucide-react"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import type { PracticeQuestion } from "@/app/api/learning-path/practice/route"
import { cn } from "@/lib/utils"

type Props = { chapterId: string; lessonId: string; itemId: string; disabled: boolean; isPremium: boolean }

export function LessonPractice({ chapterId, lessonId, itemId, disabled, isPremium }: Props) {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [questions, setQuestions] = useState<PracticeQuestion[]>([])
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<number[]>([])
  const [error, setError] = useState("")
  const pending = useRef<AbortController | null>(null)
  const question = questions[index]
  const answer = answers[index]
  const score = answers.filter((a, i) => questions[i]?.correctIndex === a).length

  useEffect(() => () => pending.current?.abort(), [])

  async function generate() {
    pending.current?.abort()
    const controller = new AbortController()
    pending.current = controller
    setQuestions([])
    setAnswers([])
    setIndex(0)
    setError("")
    try {
      const response = await fetch("/api/learning-path/practice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chapterId, lessonId, itemId }),
        signal: controller.signal,
      })
      const data = await response.json()
      if (controller.signal.aborted) return
      if (!response.ok) setError(data.error || "Generarea a eșuat.")
      else {
        trackFunnelEvent("practice_test_started", { test_type: "personalized", questions: data.questions.length })
        setQuestions(data.questions)
      }
    } catch {
      if (!controller.signal.aborted) setError("Nu am putut încărca întrebările. Verifică conexiunea.")
    }
  }

  const action = "w-full rounded-full bg-violet-600 py-3 font-semibold text-white hover:bg-violet-700"
  return (
    <Dialog open={open} onOpenChange={next => {
      if (next && !user) return promptGuest("path")
      if (next && !isPremium) trackFunnelEvent("premium_offer_viewed", { placement: "personalized_practice" })
      setOpen(next)
      if (next && isPremium) void generate()
      else pending.current?.abort()
    }}>
      <DialogTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          aria-label={isPremium ? "Generează întrebări personalizate din lecție" : "Vezi antrenamentul personalizat Premium"}
          title="Antrenament personalizat"
          className="group pointer-events-auto absolute bottom-0 right-4 h-[76px] w-[76px] rounded-full transition-transform hover:-translate-y-1 focus-visible:outline-violet-600 active:scale-95"
        >
          <span className="absolute inset-x-1 bottom-1 h-10 rounded-[50%] bg-[radial-gradient(ellipse_at_55%_25%,#767580,#393841_75%)] shadow-[0_5px_0_#292831,0_9px_16px_#7c3aed38]" />
          <span className="absolute bottom-5 left-5 h-2 w-9 rounded-full bg-black/50 blur-sm" />
          <span className="absolute left-2 top-1 flex h-12 w-[60px] -rotate-45 items-center justify-center drop-shadow-md transition-transform group-hover:-translate-y-1">
            <span className="h-3 w-12 rounded-full bg-gradient-to-b from-pink-100 via-pink-300 to-fuchsia-500" />
            <span className="absolute left-2 h-8 w-4 rounded-[50%] bg-gradient-to-b from-pink-200 via-fuchsia-400 to-violet-500 shadow-[-5px_0_0_#c084fc]" />
            <span className="absolute right-2 h-8 w-4 rounded-[50%] bg-gradient-to-b from-amber-100 via-orange-300 to-pink-500 shadow-[5px_0_0_#fb923c]" />
            <span className="absolute left-1 h-3 w-2 rounded-full bg-violet-200" />
          </span>
          {!isPremium && (
            <span className="absolute bottom-0 right-0 grid size-6 place-items-center rounded-full border-2 border-white bg-violet-600 text-white">
              <Lock className="size-3" aria-hidden />
            </span>
          )}
        </button>
      </DialogTrigger>
      {!isPremium ? <PracticeOffer /> : (
        <DialogContent overlayClassName="bg-black/40" className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-3xl bg-white text-zinc-900 sm:rounded-3xl">
          <DialogTitle className="flex items-center gap-2 pr-5 text-lg">
            <Dumbbell className="shrink-0 text-violet-600" /> Antrenament personalizat
          </DialogTitle>
          <DialogDescription className="sr-only">Trei grile generate cu AI din această lecție.</DialogDescription>
          <div aria-live="polite" className="grid min-w-0 gap-4 break-words">
            {error ? (
              <>
                <p>{error}</p>
                <button className={action} onClick={generate}>Încearcă din nou</button>
              </>
            ) : !questions.length ? (
              <p className="flex items-center gap-3 py-6"><Loader2 className="shrink-0 animate-spin text-violet-600" />Pregătim 3 întrebări din lecție…</p>
            ) : question ? (
              <>
                <p className="text-sm font-bold text-violet-700">Întrebarea {index + 1} din {questions.length}</p>
                <p className="font-semibold">{question.prompt}</p>
                <div className="grid gap-2">
                  {question.options.map((option, i) => (
                    <button
                      key={i}
                      disabled={answer !== undefined}
                      onClick={() => {
                        if (answers.length + 1 === questions.length) {
                          trackFunnelEvent("practice_test_completed", { test_type: "personalized", questions: questions.length })
                        }
                        setAnswers([...answers, i])
                      }}
                      className={cn("flex gap-3 rounded-2xl border-2 p-3 text-left text-sm",
                        answer === undefined ? "border-zinc-200 hover:border-violet-400" :
                        i === question.correctIndex ? "border-emerald-500 bg-emerald-50" :
                        i === answer ? "border-rose-400 bg-rose-50" : "border-zinc-100")}
                    >
                      <strong>{String.fromCharCode(65 + i)}.</strong>{option}
                    </button>
                  ))}
                </div>
                {answer !== undefined && (
                  <>
                    <p className="text-sm leading-relaxed">
                      <strong>{answer === question.correctIndex ? "Corect!" : "Răspuns corect · " + String.fromCharCode(65 + question.correctIndex) + "."}</strong>{" "}
                      {question.explanation}
                    </p>
                    <button className={action} onClick={() => setIndex(index + 1)}>
                      {index + 1 === questions.length ? "Vezi rezultatul" : "Următoarea întrebare"}
                    </button>
                  </>
                )}
              </>
            ) : (
              <>
                <p className="py-4 text-center text-xl font-bold">{score} din {questions.length} răspunsuri corecte</p>
                <button className={action} onClick={generate}>Generează alt set</button>
                <button className="font-semibold text-violet-700" onClick={() => setOpen(false)}>Înapoi la lecție</button>
              </>
            )}
          </div>
        </DialogContent>
      )}
    </Dialog>
  )
}

function PracticeOffer() {
  const id = useId()
  return (
    <DialogContent
      hideClose
      overlayClassName="bg-black/40"
      className="flex max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-[590px] flex-col items-center gap-0 overflow-y-auto rounded-[22px] border-0 bg-white px-6 pb-9 pt-0 text-center text-black sm:rounded-[22px]"
      style={{
        backgroundImage: "linear-gradient(to bottom, transparent, white 48%), linear-gradient(110deg, #eee8ff, #ffe6f1 25%, #fff1d2 55%, #fff3d4)",
      }}
    >
      <DialogClose aria-label="Închide" className="absolute right-3 top-3 grid size-11 place-items-center rounded-full hover:bg-black/5 sm:right-5 sm:top-5">
        <X className="size-5" />
      </DialogClose>
      <div aria-hidden className="flex h-[min(65vw,43dvh,385px)] min-h-36 w-full shrink-0 items-center justify-center pt-[min(10vw,6dvh)]">
        <svg viewBox="0 0 220 124" className="max-h-full w-[min(49vw,220px)]">
          <defs>
            <linearGradient id={id + "-color"} x1="0" x2="1" y1="0" y2="0">
              <stop stopColor="#829dff" />
              <stop offset=".23" stopColor="#aa90f5" />
              <stop offset=".46" stopColor="#ff93d9" />
              <stop offset=".72" stopColor="#ffb57d" />
              <stop offset="1" stopColor="#ffdc40" />
            </linearGradient>
            <linearGradient id={id + "-shine"} x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="white" stopOpacity=".4" />
              <stop offset=".58" stopColor="white" stopOpacity="0" />
              <stop offset="1" stopColor="#ffedd9" stopOpacity=".22" />
            </linearGradient>
          </defs>
          <g transform="rotate(-26 110 64)">
            <g fill={`url(#${id}-color)`}>
              <path id={id + "-shape"} d="M37 40H50Q54 35 67 35Q71 30 80 30H90Q103 30 103 52H117Q117 30 130 30H140Q149 30 153 35Q166 35 170 40H183C201 40 201 88 183 88H170Q166 93 153 93Q149 98 140 98H130Q117 98 117 76H103Q103 98 90 98H80Q71 98 67 93Q54 93 50 88H37C19 88 19 40 37 40Z" />
            </g>
            <use href={`#${id}-shape`} fill={`url(#${id}-shine)`} />
            {[[37,24],[53,28],[72,33],[130,33],[151,28],[169,24]].map(([x,r]) => (
              <ellipse key={x} cx={x} cy="64" rx={r * .48} ry={r} fill={`url(#${id}-shine)`} />
            ))}
            <ellipse cx="37" cy="64" rx="12" ry="24" fill="#b5caff" opacity=".55" />
            <ellipse cx="37" cy="64" rx="3" ry="7" fill="#788ee5" opacity=".6" />
            <ellipse cx="130" cy="64" rx="15" ry="33" fill="#ffe2ed" opacity=".38" />
          </g>
          {[[19,70,8,"#e1ddfa"],[32,53,9,"#e9e4fa"],[98,86,12,"#ffe4fa"],[121,12,8,"#fae3f6"],[188,76,15,"#ffeadb"],[216,51,6,"#ffecd9"]].map(([x,y,size,color]) => (
            <rect key={x} width={size} height={size} fill={String(color)} transform={`translate(${x} ${y}) rotate(45) translate(${-Number(size)/2} ${-Number(size)/2})`} />
          ))}
        </svg>
      </div>
      <DialogTitle className="max-w-[410px] text-balance text-[clamp(1.2rem,4.5vw,1.5rem)] font-extrabold leading-tight tracking-tight">
        Învață mai repede cu exerciții personalizate, doar cu Premium
      </DialogTitle>
      <DialogDescription className="sr-only">
        Primești trei întrebări adaptate progresului tău în lecție și explicații după fiecare răspuns.
      </DialogDescription>
      <Link
        href="/pricing"
        className="mt-7 flex min-h-[52px] w-full max-w-[350px] shrink-0 items-center justify-center rounded-full bg-[linear-gradient(100deg,#7596ff,#fb92da_51%,#fbd55c)] px-4 py-3 text-[15px] font-semibold text-[#241737] shadow-[inset_0_-4px_0_#30204040] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 sm:text-base"
      >
        Deblochează exercițiile personalizate
      </Link>
    </DialogContent>
  )
}
