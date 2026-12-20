"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { useReducedMotion } from "framer-motion"
import * as Dialog from "@radix-ui/react-dialog"
import { ArrowRight, BookOpen, Check, KeyRound, LoaderCircle } from "lucide-react"
import type { FirstPathChoice } from "@/lib/learning-path-keys"
import { markLearningPathUnlocksChanged } from "@/lib/learning-path-key-events"
import { FizicaLessonIrisTransition } from "@/components/invata/fizica-lesson-iris-transition"

type Phase = "pick" | "unlocking" | "covering" | "revealed" | "leaving"

export function FirstPathUnlockOverlay({ paths, unlimitedKeys }: { paths: FirstPathChoice[]; unlimitedKeys: boolean }) {
  const router = useRouter()
  const reduce = useReducedMotion()
  const [phase, setPhase] = useState<Phase>("pick")
  const [selectedId, setSelectedId] = useState(paths[0]?.chapterId)
  const pending = paths.find((path) => path.chapterId === selectedId) ?? paths[0]
  const [error, setError] = useState<string | null>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const hrefRef = useRef<string | null>(null)
  const phaseRef = useRef(phase)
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
    const timer = window.setTimeout(() => setPhase("leaving"), reduce ? 0 : 650)
    return () => window.clearTimeout(timer)
  }, [phase, reduce])

  const confirmPath = async () => {
    if (!pending || phaseRef.current !== "pick") return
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
        setPhase("pick")
        phaseRef.current = "pick"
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
      setPhase("pick")
      phaseRef.current = "pick"
      setError("Conexiunea a eșuat. Încearcă din nou.")
    }
  }

  const showStartScreen = phase === "revealed" || phase === "leaving"
  const irisActive = phase === "covering" || phase === "leaving"

  if (!pending) return null
  const busy = phase !== "pick"

  return (
    <>
      <Dialog.Root open>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[640] bg-black/35 motion-safe:animate-in motion-safe:fade-in-0" />
          <Dialog.Content
            aria-describedby={undefined}
            onEscapeKeyDown={(event) => event.preventDefault()}
            onInteractOutside={(event) => event.preventDefault()}
            onOpenAutoFocus={(event) => {
              event.preventDefault()
              titleRef.current?.focus({ preventScroll: true })
            }}
            className={showStartScreen
              ? "fixed inset-0 z-[650] flex flex-col items-center justify-center bg-white outline-none"
              : "fixed inset-x-0 bottom-0 z-[650] mx-auto flex max-h-[88dvh] flex-col overflow-y-auto overscroll-contain [@media(max-height:480px)]:max-h-[100dvh] rounded-t-[1.75rem] bg-white text-[#292844] shadow-[0_-18px_40px_rgba(17,17,17,0.14)] outline-none motion-safe:animate-in motion-safe:slide-in-from-bottom motion-safe:duration-300 md:inset-y-0 md:my-auto md:h-fit md:max-h-[92dvh] md:max-w-[520px] md:rounded-[32px] md:shadow-2xl md:motion-safe:slide-in-from-bottom-4 md:motion-safe:fade-in-0"}
          >
            {showStartScreen ? (
              <>
                <span className="mb-4 grid h-16 w-16 place-items-center rounded-full bg-[#ede7ff] text-[#6036ce]">
                  <Check size={32} strokeWidth={3} aria-hidden />
                </span>
                <Dialog.Title className="text-center text-2xl font-bold">{pending.title} · Traseu deblocat</Dialog.Title>
              </>
            ) : (
              <>
                <div className="shrink-0 px-5 pb-4 pt-6 md:px-8 md:pt-8">
                  <Dialog.Title ref={titleRef} tabIndex={-1} className="text-[23px] font-bold leading-tight tracking-tight outline-none md:text-[28px]">
                    Alege primul traseu
                  </Dialog.Title>
                  <p className="mt-1.5 text-sm leading-5 text-[#69677b]">
                    {paths[0].key === "cinematica" && paths.length > 1
                      ? "Dacă începi de la zero, îți recomandăm Cinematica."
                      : "Alege cu ce vrei să începi la fizică."}
                  </p>
                </div>
                <div role="radiogroup" aria-label="Trasee de fizică" className="min-h-[84px] space-y-2 overflow-y-auto overscroll-contain px-4 py-1 md:px-7">
                  {paths.map((path) => {
                    const selected = path.chapterId === pending.chapterId
                    return (
                      <label key={path.chapterId} className="block">
                        <input
                          type="radio"
                          name="first-path"
                          className="peer sr-only"
                          checked={selected}
                          disabled={busy}
                          onChange={() => {
                            setSelectedId(path.chapterId)
                            setError(null)
                          }}
                        />
                        <span className={`flex cursor-pointer items-center gap-3 rounded-[20px] border-2 px-3 py-2 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-violet-500 peer-focus-visible:ring-offset-2 peer-disabled:cursor-wait md:gap-4 md:py-2.5 ${
                          selected ? "border-[#8055ed] bg-[#f4f0ff]" : "border-[#ebeaf2] bg-white hover:border-[#c9bcff] hover:bg-[#faf9ff]"
                        }`}>
                          {path.iconUrl ? (
                            <img src={path.iconUrl} alt="" className="h-12 w-12 shrink-0 object-contain mix-blend-multiply md:h-14 md:w-14" />
                          ) : (
                            <BookOpen className="h-12 w-12 shrink-0 p-2 text-[#6036ce]" aria-hidden />
                          )}
                          <span className="min-w-0 flex-1">
                            <span className="block text-[15px] font-bold leading-5 md:text-base">{path.title}</span>
                            <span className="mt-0.5 block text-[13px] leading-4 text-[#69677b] md:text-sm">{path.topics}</span>
                          </span>
                          <span aria-hidden className={`grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full border-2 ${
                            selected ? "border-[#7040de] bg-[#7040de] text-white" : "border-[#d9d7e4]"
                          }`}>
                            {selected && <Check size={14} strokeWidth={3.5} />}
                          </span>
                        </span>
                      </label>
                    )
                  })}
                </div>
                <div className="shrink-0 px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 md:px-8 md:pb-8">
                  <p aria-live="polite" className="mb-3 flex flex-wrap items-center justify-center gap-x-2 text-[13px] font-semibold text-[#625e75]">
                    <span>{pending.title} · {pending.lessonCount} {pending.lessonCount === 1 ? "lecție" : "lecții"}</span>
                    {!unlimitedKeys && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#fff4ce] px-2 py-1 text-[#82570a]">
                        <KeyRound size={15} aria-hidden /> 1 cheie
                      </span>
                    )}
                  </p>
                  {error && <p role="alert" className="mb-3 text-center text-sm text-[#b42318]">{error}</p>}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={confirmPath}
                    className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#7242de] px-3 text-base font-bold text-white shadow-[0_4px_0_#4f26b5] transition hover:bg-[#6535d1] focus-visible:outline-offset-4 active:translate-y-0.5 active:shadow-[0_2px_0_#4f26b5] disabled:cursor-wait"
                  >
                    {busy ? <><LoaderCircle className="motion-safe:animate-spin" size={19} aria-hidden /> Se deblochează…</> : (
                      <>Deblochează și începe <ArrowRight size={19} aria-hidden /></>
                    )}
                  </button>
                </div>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <FizicaLessonIrisTransition active={irisActive} onComplete={onIrisComplete} />
    </>
  )
}
