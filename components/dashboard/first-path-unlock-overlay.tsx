"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { motion, useReducedMotion } from "framer-motion"
import { ArrowLeft, BookOpen, Layers, Users } from "lucide-react"
import type { FirstPathChoice } from "@/lib/learning-path-keys"
import { markLearningPathUnlocksChanged } from "@/lib/learning-path-key-events"
import { FizicaLessonIrisTransition } from "@/components/invata/fizica-lesson-iris-transition"
import { AnimatedWords, OnboardingKeyframes } from "@/components/onboarding/animated-words"

const cardSpring = { type: "spring" as const, stiffness: 380, damping: 24 }
const WORD_STAGGER_MS = 80
const WORD_DURATION_MS = 420
const WORD_START_DELAY_MS = 80
const HOLD_AFTER_WORDS_MS = 1600
const START_LINE = "Haide să începem să învățăm"
const HOLD_MS = 2000
const PLACEHOLDER_STARTERS = 1284
function countWord(count: number, singular: string, plural: string) {
  return `${count} ${count === 1 ? singular : plural}`
}

function NavbarKeyGlyph({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <circle cx="8.2" cy="8.2" r="4.6" fill="none" stroke="#E6B325" strokeWidth="2.15" />
      <circle cx="8.2" cy="8.2" r="1.55" fill="#E6B325" />
      <path d="M12.1 11.4 19.6 19" fill="none" stroke="#E6B325" strokeWidth="2.15" strokeLinecap="round" />
      <path
        d="M16.15 15.55 18.35 13.35M18.05 17.45 20.15 15.35"
        fill="none"
        stroke="#E6B325"
        strokeWidth="2.15"
        strokeLinecap="round"
      />
    </svg>
  )
}

function PathStat({
  icon: Icon,
  label,
}: {
  icon: typeof BookOpen
  label: string
}) {
  return (
    <p className="inline-flex items-center gap-1.5">
      <Icon className="h-4 w-4 shrink-0 text-[#9a9aa2]" strokeWidth={2} aria-hidden />
      <span>{label}</span>
    </p>
  )
}

type ChargeSound = {
  context: AudioContext
  oscillator: OscillatorNode
  gain: GainNode
}

function startChargeSound(): ChargeSound | null {
  const AudioCtx = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtx) return null
  const context = new AudioCtx()
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = "sine"
  oscillator.frequency.setValueAtTime(196, context.currentTime)
  oscillator.frequency.linearRampToValueAtTime(523, context.currentTime + HOLD_MS / 1000)
  gain.gain.setValueAtTime(0.0001, context.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.045, context.currentTime + 0.08)
  oscillator.connect(gain)
  gain.connect(context.destination)
  oscillator.start()
  void context.resume()
  return { context, oscillator, gain }
}

function stopChargeSound(sound: ChargeSound | null) {
  if (!sound) return
  const { context, oscillator, gain } = sound
  const now = context.currentTime
  gain.gain.cancelScheduledValues(now)
  gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), now)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08)
  oscillator.stop(now + 0.09)
  window.setTimeout(() => void context.close(), 160)
}

const listVariants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.08, delayChildren: 0.12 },
  },
}

const pathVariants = {
  hidden: { opacity: 0, y: 28, scale: 0.92 },
  show: { opacity: 1, y: 0, scale: 1, transition: cardSpring },
}

const reducedPathVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.2 } },
}

type Phase = "pick" | "confirm" | "unlocking" | "covering" | "revealed" | "leaving"

export function FirstPathUnlockOverlay({ paths }: { paths: FirstPathChoice[] }) {
  const router = useRouter()
  const reduce = useReducedMotion()
  const [phase, setPhase] = useState<Phase>("pick")
  const [pending, setPending] = useState<FirstPathChoice | null>(null)
  const [error, setError] = useState<string | null>(null)
  const hrefRef = useRef<string | null>(null)
  const phaseRef = useRef(phase)
  const holdFrameRef = useRef<number | null>(null)
  const chargeSoundRef = useRef<ChargeSound | null>(null)
  const [holdProgress, setHoldProgress] = useState(0)
  phaseRef.current = phase

  const goToFirstItem = useCallback(() => {
    const href = hrefRef.current
    if (!href) return
    router.push(href)
  }, [router])

  const onIrisComplete = useCallback(() => {
    if (phaseRef.current === "covering") {
      setPhase("revealed")
      return
    }
    if (phaseRef.current === "leaving") {
      goToFirstItem()
    }
  }, [goToFirstItem])

  useEffect(() => {
    if (phase !== "revealed") return
    const wordCount = START_LINE.split(" ").length
    const wordsDoneMs = WORD_START_DELAY_MS + (wordCount - 1) * WORD_STAGGER_MS + WORD_DURATION_MS
    const delay = reduce ? 700 : wordsDoneMs + HOLD_AFTER_WORDS_MS
    const timer = window.setTimeout(() => setPhase("leaving"), delay)
    return () => window.clearTimeout(timer)
  }, [phase, reduce])

  const stopHold = useCallback((reset: boolean) => {
    if (holdFrameRef.current !== null) {
      cancelAnimationFrame(holdFrameRef.current)
      holdFrameRef.current = null
    }
    stopChargeSound(chargeSoundRef.current)
    chargeSoundRef.current = null
    if (reset) setHoldProgress(0)
  }, [])

  useEffect(() => () => stopHold(false), [stopHold])

  const beginHold = () => {
    if (phase !== "confirm") return
    stopHold(false)
    setHoldProgress(0)
    chargeSoundRef.current = startChargeSound()
    const startedAt = performance.now()
    const tick = (now: number) => {
      const next = Math.min(1, (now - startedAt) / HOLD_MS)
      setHoldProgress(next)
      if (next >= 1) {
        holdFrameRef.current = null
        stopChargeSound(chargeSoundRef.current)
        chargeSoundRef.current = null
        void confirmPath()
        return
      }
      holdFrameRef.current = requestAnimationFrame(tick)
    }
    holdFrameRef.current = requestAnimationFrame(tick)
  }

  const cancelHold = () => {
    if (phaseRef.current === "unlocking" || phaseRef.current === "covering") return
    stopHold(true)
  }

  const choosePath = (path: FirstPathChoice) => {
    if (phase !== "pick") return
    setPending(path)
    setError(null)
    setPhase("confirm")
  }

  const confirmPath = async () => {
    if (!pending || phaseRef.current === "unlocking") return
    phaseRef.current = "unlocking"
    setPhase("unlocking")
    setError(null)
    try {
      const response = await fetch("/api/learning-path/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ chapterId: pending.chapterId, includeStart: true }),
      })
      const data = (await response.json().catch(() => ({}))) as {
        error?: string
        firstItemHref?: string | null
      }
      if (!response.ok) {
        setPhase("confirm")
        phaseRef.current = "confirm"
        setHoldProgress(0)
        setError(data.error || "Nu am putut debloca traseul.")
        return
      }
      markLearningPathUnlocksChanged()
      const firstItemHref = typeof data.firstItemHref === "string" ? data.firstItemHref : null
      const href = firstItemHref ?? `/invata?deblocat=${encodeURIComponent(pending.slug)}`
      hrefRef.current = href
      router.prefetch(href)
      setPhase("covering")
    } catch {
      setPhase("confirm")
      phaseRef.current = "confirm"
      setHoldProgress(0)
      setError("Conexiunea a eșuat. Încearcă din nou.")
    }
  }

  const showStartScreen = phase === "revealed" || phase === "leaving"
  const irisActive = phase === "covering" || phase === "leaving"

  return (
    <>
    <OnboardingKeyframes />
    {showStartScreen ? (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="first-path-unlocked-title"
        className="fixed inset-0 z-[600] flex items-center justify-center bg-white px-6"
      >
        {reduce ? (
          <h1
            id="first-path-unlocked-title"
            className="max-w-3xl text-center text-[1.75rem] font-bold leading-tight text-[#111111] sm:text-4xl"
          >
            {START_LINE}
          </h1>
        ) : (
          <h1 id="first-path-unlocked-title" className="max-w-3xl text-center">
            <AnimatedWords
              as="span"
              text={START_LINE}
              className="text-[1.75rem] font-bold leading-tight text-[#111111] sm:text-4xl"
            />
          </h1>
        )}
      </div>
    ) : null}
    {phase === "pick" || phase === "confirm" || phase === "unlocking" || phase === "covering" ? (
    <div className="fixed inset-0 z-[600] flex items-center justify-center overflow-y-auto bg-black/45 p-3 sm:px-4">
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="first-path-title"
        initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={reduce ? { duration: 0.2 } : cardSpring}
        className="relative my-auto w-full max-w-3xl rounded-3xl bg-white p-4 shadow-[0_24px_70px_rgba(17,17,17,0.2)] sm:rounded-[32px] sm:p-8 lg:max-w-6xl lg:p-12"
      >
        {phase === "pick" ? (
          <>
            <h2 id="first-path-title" className="text-center text-xl font-bold leading-tight text-[#111111] sm:text-2xl lg:text-4xl">
              Alege primul traseu pentru BAC
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-center text-sm text-[#6b6578] sm:mt-2 lg:mt-3 lg:max-w-lg lg:text-base">
              Cheia deblochează tot traseul, cu toți itemii.
            </p>
            <motion.div
              className="mt-4 grid gap-2 sm:mt-6 sm:grid-cols-3 sm:gap-3 lg:mt-10 lg:gap-5"
              variants={reduce ? undefined : listVariants}
              initial="hidden"
              animate="show"
            >
              {paths.map((path) => (
                <motion.button
                  key={path.key}
                  type="button"
                  variants={reduce ? reducedPathVariants : pathVariants}
                  whileHover={reduce ? undefined : { scale: 1.035, boxShadow: "0 18px 40px rgba(17,17,17,0.12)" }}
                  whileTap={reduce ? undefined : { scale: 0.96 }}
                  onClick={() => choosePath(path)}
                  style={{ boxShadow: "0 0 0 rgba(17,17,17,0)" }}
                  className="flex min-h-0 flex-row items-center gap-3 rounded-2xl border-2 border-[#c4c4c4] bg-white px-3 py-2.5 text-left sm:min-h-48 sm:flex-col sm:justify-center sm:gap-0 sm:rounded-[24px] sm:px-4 sm:py-5 sm:text-center lg:min-h-72 lg:rounded-[28px] lg:px-6 lg:py-10"
                >
                  {path.iconUrl ? (
                    <img src={path.iconUrl} alt="" className="h-11 w-11 shrink-0 object-contain sm:h-16 sm:w-16 lg:h-28 lg:w-28" />
                  ) : (
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f6f6f6] text-[#7c3aed] sm:h-16 sm:w-16 sm:rounded-2xl lg:h-28 lg:w-28">
                      <BookOpen className="h-5 w-5 sm:h-8 sm:w-8 lg:h-12 lg:w-12" aria-hidden />
                    </span>
                  )}
                  <span className="text-sm font-semibold leading-snug text-[#1c1726] sm:mt-3 lg:mt-5 lg:text-lg">
                    {path.title}
                  </span>
                </motion.button>
              ))}
            </motion.div>
          </>
        ) : pending ? (
          <>
          <button
            type="button"
            aria-label="Înapoi la trasee"
            onClick={() => {
              stopHold(true)
              setPhase("pick")
              setPending(null)
              setError(null)
            }}
            disabled={phase === "unlocking"}
            className="absolute left-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full text-[#111111] disabled:opacity-40 lg:left-6 lg:top-6"
          >
            <ArrowLeft className="h-6 w-6" />
          </button>
          <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
            <div className="w-fit max-w-full">
              <div className="flex items-center gap-4 sm:gap-5">
                {pending.iconUrl ? (
                  <img src={pending.iconUrl} alt="" className="h-20 w-20 shrink-0 object-contain sm:h-24 sm:w-24" />
                ) : (
                  <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-[#f6f6f6] text-[#7c3aed] sm:h-24 sm:w-24">
                    <BookOpen className="h-10 w-10" aria-hidden />
                  </span>
                )}
                <div className="min-w-0">
                  <h2 id="first-path-title" className="text-xl font-bold leading-tight text-[#111111] sm:text-2xl">
                    {pending.title}
                  </h2>
                  <div
                    role="progressbar"
                    aria-valuenow={0}
                    aria-valuemax={Math.max(pending.lessonCount, 1)}
                    aria-label={`Progres capitole: 0 din ${pending.lessonCount ?? 0} completate`}
                    className="mt-3 flex w-full gap-1 lg:max-w-sm"
                  >
                    {Array.from({ length: Math.max(pending.lessonCount, 1) }, (_, index) => (
                      <div key={index} className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-[#ececec] lg:h-1.5" />
                    ))}
                  </div>
                </div>
              </div>
              <div className="mt-6 flex w-full flex-col items-center gap-2 text-center text-sm font-semibold text-[#22192d] lg:flex-row lg:justify-center lg:gap-8">
                <div className="flex items-center justify-center gap-4 lg:contents">
                  <PathStat icon={BookOpen} label={countWord(pending.itemCount ?? 0, "lecție", "lecții")} />
                  <PathStat icon={Layers} label={countWord(pending.lessonCount ?? 0, "capitol", "capitole")} />
                </div>
                <PathStat
                  icon={Users}
                  label={`${PLACEHOLDER_STARTERS.toLocaleString("ro-RO")} de persoane au început traseul`}
                />
              </div>
            </div>

            <div className="flex w-full shrink-0 flex-col items-center lg:w-72">
              <p className="mb-3 inline-flex items-center gap-2 text-2xl font-bold text-[#111111] sm:text-lg">
                <span>1</span>
                <NavbarKeyGlyph className="h-10 w-10 sm:h-8 sm:w-8" />
                <span className="sr-only">cheie va fi folosită</span>
              </p>
              <button
                type="button"
                disabled={phase === "unlocking"}
                onPointerDown={(event) => {
                  if (event.button !== 0) return
                  event.currentTarget.setPointerCapture(event.pointerId)
                  beginHold()
                }}
                onPointerUp={cancelHold}
                onPointerCancel={cancelHold}
                onContextMenu={(event) => event.preventDefault()}
                className="relative inline-flex min-h-14 w-full select-none items-center justify-center overflow-hidden rounded-full bg-[#f8e7b0] px-6 py-4 text-base font-semibold shadow-[0_4px_0_#c4922a] touch-manipulation disabled:opacity-70"
              >
                <span
                  aria-hidden
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#f0c94a] to-[#E6B325]"
                  style={{ width: `${holdProgress * 100}%` }}
                />
                <span className="relative z-[1] text-[#7a5410]">
                  {phase === "unlocking" ? "Se deblochează…" : "Deblochează"}
                </span>
              </button>
              <p className="mt-3 text-center text-sm font-medium text-[#6b6578]">Ține apăsat pentru a debloca</p>
              {error ? <p className="mt-3 text-center text-sm font-medium text-[#b42318]">{error}</p> : null}
            </div>
          </div>
          </>
        ) : null}
      </motion.div>
    </div>
    ) : null}
    <FizicaLessonIrisTransition active={irisActive} onComplete={onIrisComplete} />
    </>
  )
}
