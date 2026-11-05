"use client"

import { useState, type MouseEvent, type ReactNode } from "react"
import Link from "next/link"
import { ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { lpAiChatDesktopRightInset } from "@/lib/learning-path-ai-chat-layout"
import { EloGainCard } from "@/components/invata/elo-gain-card"
import { useLearningPathExplainChat } from "@/components/invata/learning-path-explain-chat-context"
import type { LearningPathEloAward } from "@/lib/learning-path-elo"
import { playButtonClickSound } from "@/lib/platform-sounds"

import { useLearningPathContinueFlow } from "@/hooks/use-learning-path-continue-flow"
import type { LearningPathFlashcardBridge } from "@/lib/learning-path-flashcard-bridge"

function playClickSound() {
  playButtonClickSound()
}

type ProblemBarState = "verify" | "correct" | "incorrect"

interface ProblemFeedbackBarProps {
  state: ProblemBarState
  hasAnswer: boolean
  nextItemHref: string
  onVerify: () => void
  onRetry: () => void
  onContinue?: () => Promise<void> | void
  onExplain?: () => void
  eloAward?: LearningPathEloAward | null
  answerSlot: React.ReactNode
  /** Etichetă buton după răspuns greșit (implicit: „Continuă”). */
  retryLabel?: string
  flashcardBridge?: LearningPathFlashcardBridge | null
  containerClassName?: string
  /** Feedback afișat în cardul de jos pe mobil, după verificare. */
  feedback?: ReactNode
}

export function ProblemFeedbackBar({
  state,
  hasAnswer,
  nextItemHref,
  onVerify,
  onRetry,
  onContinue,
  onExplain,
  eloAward,
  answerSlot,
  retryLabel = "Continuă",
  flashcardBridge,
  containerClassName,
  feedback,
}: ProblemFeedbackBarProps) {
  const { proceedAfterCorrect } = useLearningPathContinueFlow({
    nextItemHref,
    onContinue,
    flashcardBridge,
  })
  const explainChat = useLearningPathExplainChat()
  const bottomBarDesktopInset = Boolean(
    explainChat?.insightOpen && explainChat?.isDesktopViewport
  )
  const [showEloCard, setShowEloCard] = useState(false)
  const isVerified = state === "correct" || state === "incorrect"
  const isCorrect = state === "correct"
  const shouldShowEloCard = Boolean(eloAward?.awarded && eloAward.awardAmount > 0)

  const handleContinue = async (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    playClickSound()
    if (shouldShowEloCard && !showEloCard) {
      setShowEloCard(true)
      return
    }
    await proceedAfterCorrect()
  }

  const continueAfterEloCard = async () => {
    playClickSound()
    await proceedAfterCorrect()
  }

  return (
    <>
      <div
        className={cn(
          "fixed inset-x-0 bottom-0 z-[300]",
          isVerified && "max-lg:animate-in max-lg:slide-in-from-bottom-4 max-lg:duration-300",
          lpAiChatDesktopRightInset(bottomBarDesktopInset),
          !isVerified &&
            "flex items-center justify-between gap-3 border-t border-[#eee7f3] bg-white/95 px-4 py-2.5 backdrop-blur-sm sm:gap-4 sm:px-6 sm:py-4",
          isVerified &&
            "flex flex-col bg-white px-4 pt-3 shadow-[0_-10px_30px_rgba(0,0,0,0.08)] max-lg:rounded-t-[28px] max-lg:border max-lg:border-[#dedede] lg:flex-row lg:items-center lg:justify-between lg:gap-4 lg:border-t lg:px-6 lg:py-4 lg:shadow-none",
          isVerified && state === "incorrect" && "lg:border-gray-200 lg:bg-gray-100",
          isVerified && state === "correct" && "lg:border-emerald-200 lg:bg-emerald-50",
          containerClassName,
        )}
        style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom, 0px))" }}
      >
        {state === "verify" && (
          <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:gap-3">
            <div className="min-w-0 flex-1">{answerSlot}</div>
            <button
              type="button"
              onClick={onVerify}
              disabled={!hasAnswer}
              className={cn(
                "w-full shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold transition-[transform,box-shadow] sm:w-auto sm:px-6 sm:py-3",
                hasAnswer
                  ? "bg-[#2a2a2a] text-white shadow-[0_3px_0_#050505] hover:translate-y-0.5 hover:shadow-[0_1px_0_#050505]"
                  : "cursor-not-allowed bg-gray-300 text-gray-500",
              )}
            >
              Verifică
            </button>
          </div>
        )}

        {isVerified && (
          <div className="mx-auto flex w-full max-w-2xl flex-col items-stretch gap-3 px-1 text-center lg:flex-row lg:items-center lg:justify-center lg:gap-10 lg:px-4 lg:text-left">
            <div className="mx-auto h-1 w-12 shrink-0 rounded-full bg-[#bdbdbd] lg:hidden" aria-hidden />
            <div className="flex items-center justify-center gap-2 lg:justify-start lg:gap-3">
              {isCorrect ? (
                <>
                  <span className="text-xl sm:text-3xl" aria-hidden>
                    🎉
                  </span>
                  <span className="text-base font-bold text-[#111111] sm:text-xl">Corect!</span>
                  {shouldShowEloCard ? (
                    <span className="text-sm font-semibold text-emerald-600 sm:text-lg">
                      +{eloAward?.awardAmount ?? 15} ELO
                    </span>
                  ) : null}
                </>
              ) : (
                <>
                  <span className="text-xl sm:text-3xl" aria-hidden>
                    🎯
                  </span>
                  <span className="text-base font-bold text-[#111111] sm:text-xl">Incorect</span>
                </>
              )}
            </div>

            {feedback ? (
              <div className="max-h-[30vh] overflow-y-auto text-left text-sm font-medium leading-relaxed text-[#333] lg:hidden [&_.katex]:text-[#333] [&_p]:my-0">
                {feedback}
              </div>
            ) : null}

            <div className="flex w-full shrink-0 items-center gap-2 lg:w-auto">
              <button
                type="button"
                onClick={onExplain}
                className="flex-1 rounded-full border border-gray-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#111111] transition-colors hover:bg-gray-50 lg:flex-none lg:px-4 lg:py-2.5 lg:text-base"
              >
                De ce?
              </button>
              {isCorrect ? (
                <Link
                  href={nextItemHref}
                  onClick={handleContinue}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_3px_0_#047857] transition-[transform,box-shadow] hover:translate-y-0.5 hover:bg-emerald-700 hover:shadow-[0_1px_0_#047857] lg:flex-none lg:gap-2 lg:px-5 lg:py-2.5 lg:text-base"
                >
                  Continuă
                  <ChevronRight className="h-4 w-4" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border-2 border-gray-400 bg-white px-4 py-2.5 text-sm font-semibold text-[#4d4d4d] transition-colors hover:bg-gray-50 lg:flex-none lg:gap-2 lg:px-5 lg:py-2.5 lg:text-base"
                >
                  {retryLabel}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {showEloCard && eloAward ? (
        <EloGainCard award={eloAward} onContinue={continueAfterEloCard} />
      ) : null}
    </>
  )
}
