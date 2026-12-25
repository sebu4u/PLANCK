"use client"

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { X, ChevronLeft, ChevronRight } from "lucide-react"
import { Drawer } from "vaul"
import { useIsMobile } from "@/hooks/use-mobile"
import { useAuth } from "@/components/auth-provider"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { supabase } from "@/lib/supabaseClient"
import type { LearningPathLessonItem } from "@/lib/supabase-learning-paths"
import type { QuizQuestion } from "@/lib/types/quiz-questions"
import {
  GrilaLessonProvider,
  useGrilaLesson,
} from "@/components/invata/grila-lesson-context"
import { ProblemFeedbackBar } from "@/components/invata/problem-feedback-bar"
import { fireLearningPathCorrectConfetti } from "@/lib/learning-path-confetti"
import { useLearningPathItemCompletion } from "@/hooks/use-learning-path-item-completion"
import { useLearningPathCorrectAnswerElo } from "@/hooks/use-learning-path-correct-answer-elo"
import { useMomentumTrigger } from "@/hooks/engagement/use-momentum-trigger"
import { useStreakTrigger } from "@/hooks/engagement/use-streak-trigger"
import { useStuckTrigger } from "@/hooks/engagement/use-stuck-trigger"
import { LessonXpBadge } from "@/components/invata/lesson-xp-badge"
import { ReportIssueButton } from "@/components/content-reports/report-issue-button"
import { AddToAssignmentButton } from "@/components/classrooms/teacher-assignment-tray"
import type { LearningPathEloAward } from "@/lib/learning-path-elo"
import {
  formatGrilaLearningPathContext,
  LEARNING_PATH_EXPLAIN_INITIAL_PROMPT,
} from "@/lib/learning-path-insight-context"
import {
  LearningPathExplainChatProvider,
  useLearningPathExplainChat,
} from "@/components/invata/learning-path-explain-chat-context"
import {
  useNavigateToNextLearningPathItem,
  useNavigateToPrevLearningPathItem,
  useOptionalLearningPathItemNavigation,
} from "@/components/invata/learning-path-item-navigation-context"
import { LearningPathItemChromeProvider, useLearningPathItemChrome, useRegisterLearningPathAiContext } from "@/components/invata/learning-path-item-chrome-context"
import { LearningPathItemSlideContainer } from "@/components/invata/learning-path-item-slide-container"
import { learningPathItemEnterUpClass } from "@/components/invata/learning-path-item-enter-up"
import type { LearningPathFlashcardBridge } from "@/lib/learning-path-flashcard-bridge"
import { useLearningPathFlashcardFlow } from "@/components/invata/learning-path-flashcard-flow-context"
import {
  LearningPathFlashcardOfferScreen,
  LearningPathFlashcardSessionScreen,
} from "@/components/invata/learning-path-flashcard-item-screens"
import { lpAiChatDesktopMargin, lpAiChatDesktopRightInset } from "@/lib/learning-path-ai-chat-layout"
import { LoadingVideoOverlay } from "@/components/loading-video-overlay"

const CTA_GLOW_TINT = "rgba(221, 211, 255, 0.84)"

import { playButtonClickSound } from "@/lib/platform-sounds"

function playClickSound() {
  playButtonClickSound()
}

interface LessonItemShellProps {
  chapterSlug: string
  lessonSlug: string
  itemIndex: number
  items: LearningPathLessonItem[]
  lessonId: string
  currentItemId: string
  /** Din DB la SSR; shell-ul confirmă din nou la client după login. */
  initialCurrentItemCompleted?: boolean
  /** Itemii deja marcați ca finalizați în lecția curentă (SSR + API la navigare). */
  completedItemIdsForLesson?: string[]
  /** Itemii din lecția Fizică (assignment), când utilizatorul vine de pe /invata/fizica. */
  fizicaAssignmentItemIds?: string[]
  lessonBaseHref: string
  /** Destinația la ieșirea din lecție. Implicit `lessonBaseHref`; pentru Fizică, harta `/invata/fizica`. */
  exitHref?: string
  /** Lecția ascunsă de onboarding: ieșirea afișează loading-ul standard (ca pe dashboard) în loc de un flash. */
  isOnboardingLesson?: boolean
  isTextLesson: boolean
  hideBottomCta?: boolean
  overflowHidden?: boolean
  fullWidth?: boolean
  /** When set, bottom „Continuă” controls grila verify + navigation (learning-path grila items). */
  grilaQuestion?: QuizQuestion | null
  chapterId?: string | null
  itemTitle?: string | null
  isTest?: boolean
  baseAiContext?: string
  children: React.ReactNode
}

function LessonItemShellInner({
  chapterSlug,
  lessonSlug,
  itemIndex,
  items,
  lessonId,
  currentItemId,
  initialCurrentItemCompleted = false,
  completedItemIdsForLesson = [],
  fizicaAssignmentItemIds,
  lessonBaseHref,
  exitHref,
  isOnboardingLesson = false,
  isTextLesson,
  hideBottomCta = false,
  overflowHidden = false,
  fullWidth = false,
  grilaQuestion = null,
  chapterId = null,
  itemTitle = null,
  children,
}: LessonItemShellProps) {
  const explainChat = useLearningPathExplainChat()
  const insightDesktopOpen = Boolean(
    explainChat?.insightOpen && explainChat?.isDesktopViewport
  )
  const mobileChatDisplacesContent = Boolean(explainChat?.mobileSheetDisplacesContent)
  const { user } = useAuth()
  const router = useRouter()
  const isMobile = useIsMobile()
  const [showQuitDialog, setShowQuitDialog] = useState(false)
  const [isExitingLesson, setIsExitingLesson] = useState(false)
  const [showPrevItemCue, setShowPrevItemCue] = useState(false)
  const [showNextItemCue, setShowNextItemCue] = useState(false)
  const [currentItemCompleted, setCurrentItemCompleted] = useState(initialCurrentItemCompleted)
  const usesFizicaAssignmentProgress =
    Boolean(fizicaAssignmentItemIds?.length)
  const exitTargetHref = exitHref ?? lessonBaseHref

  const progressItemIds = usesFizicaAssignmentProgress
    ? fizicaAssignmentItemIds!
    : items.map((lessonItem) => lessonItem.id)

  const [completedItemIds, setCompletedItemIds] = useState(
    () => new Set(usesFizicaAssignmentProgress ? [] : completedItemIdsForLesson),
  )
  const [fizicaSessionCompletedIds, setFizicaSessionCompletedIds] = useState(
    () => new Set<string>(),
  )
  const prevArrowHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const nextArrowHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pushMomentum = useMomentumTrigger()
  useStreakTrigger({ enabled: Boolean(user?.id) })

  const itemNavigation = useOptionalLearningPathItemNavigation()
  const nextItemHref =
    itemNavigation?.nextItemHref ??
    (itemIndex < items.length ? `${lessonBaseHref}/${itemIndex + 1}` : lessonBaseHref)
  const prevItemHref =
    itemNavigation ? itemNavigation.prevItemHref : (itemIndex > 1 ? `${lessonBaseHref}/${itemIndex - 1}` : null)
  const isLastItem = itemNavigation?.isLastItem ?? itemIndex >= items.length
  const shouldSkipMomentumToast = Boolean(
    isLastItem && itemNavigation?.usesFizicaLessonCompletionScreen,
  )
  const chrome = useLearningPathItemChrome()
  const edgeToEdge = chrome?.edgeToEdge ?? false
  const flashcardFlow = useLearningPathFlashcardFlow()
  const navSlideDirection = itemNavigation?.slideDirection ?? "forward"
  const slideDirection = flashcardFlow.isActive ? flashcardFlow.slideDirection : navSlideDirection
  const slideKey = flashcardFlow.isActive ? flashcardFlow.slideKey : currentItemId
  const effectiveHideBottomCta = hideBottomCta || flashcardFlow.isActive
  const navigateToNextItem = useNavigateToNextLearningPathItem(nextItemHref)
  const navigateToPrevItem = useNavigateToPrevLearningPathItem(prevItemHref)
  const animateFirstItemEntry = itemNavigation?.animateFirstItemEntry ?? false
  const currentItem = items.find((item) => item.id === currentItemId)

  const completedItemIdsKey = completedItemIdsForLesson.join(",")
  const lessonProgress = useMemo(() => {
    if (usesFizicaAssignmentProgress && fizicaAssignmentItemIds?.length) {
      const total = fizicaAssignmentItemIds.length
      const index = fizicaAssignmentItemIds.indexOf(currentItemId)
      if (index < 0) return 0
      const passed =
        index + (fizicaSessionCompletedIds.has(currentItemId) ? 1 : 0)
      return passed / total
    }

    if (progressItemIds.length === 0) return 0
    const scopedItemIds = new Set(progressItemIds)
    let completedCount = 0
    for (const itemId of completedItemIds) {
      if (scopedItemIds.has(itemId)) completedCount++
    }
    return completedCount / progressItemIds.length
  }, [
    completedItemIds,
    currentItemId,
    fizicaAssignmentItemIds,
    fizicaSessionCompletedIds,
    progressItemIds,
    usesFizicaAssignmentProgress,
  ])

  const markFizicaSessionItemCompleted = useCallback(() => {
    if (!usesFizicaAssignmentProgress) return
    setFizicaSessionCompletedIds((previous) => {
      if (previous.has(currentItemId)) return previous
      const next = new Set(previous)
      next.add(currentItemId)
      return next
    })
  }, [currentItemId, usesFizicaAssignmentProgress])

  const markCurrentItemCompleted = useLearningPathItemCompletion({
    itemId: currentItemId,
    lessonId,
    isLastItem,
  })

  const continueToNextItem = useCallback(async () => {
    await markCurrentItemCompleted()
    markFizicaSessionItemCompleted()
    setCompletedItemIds((previous) => {
      if (previous.has(currentItemId)) return previous
      const next = new Set(previous)
      next.add(currentItemId)
      return next
    })
    if (!shouldSkipMomentumToast) {
      pushMomentum({
        nextHref: nextItemHref,
        isLastItem,
        itemIndex,
        totalItems: items.length,
      })
    }
    await navigateToNextItem()
  }, [currentItemId, isLastItem, itemIndex, items.length, markCurrentItemCompleted, markFizicaSessionItemCompleted, navigateToNextItem, nextItemHref, pushMomentum, shouldSkipMomentumToast])

  const markCompleteForContinue = useCallback(async () => {
    await markCurrentItemCompleted()
    markFizicaSessionItemCompleted()
    setCompletedItemIds((previous) => {
      if (previous.has(currentItemId)) return previous
      const next = new Set(previous)
      next.add(currentItemId)
      return next
    })
    if (!shouldSkipMomentumToast) {
      pushMomentum({
        nextHref: nextItemHref,
        isLastItem,
        itemIndex,
        totalItems: items.length,
      })
    }
  }, [currentItemId, isLastItem, itemIndex, items.length, markCurrentItemCompleted, markFizicaSessionItemCompleted, nextItemHref, pushMomentum, shouldSkipMomentumToast])

  useEffect(() => {
    setCurrentItemCompleted(initialCurrentItemCompleted)
  }, [initialCurrentItemCompleted])

  useEffect(() => {
    if (usesFizicaAssignmentProgress) return
    setCompletedItemIds(new Set(completedItemIdsForLesson))
  }, [completedItemIdsKey, lessonId, usesFizicaAssignmentProgress])

  useEffect(() => {
    if (!usesFizicaAssignmentProgress) return
    setFizicaSessionCompletedIds(new Set())
  }, [fizicaAssignmentItemIds?.join(","), usesFizicaAssignmentProgress])

  useEffect(() => {
    if (usesFizicaAssignmentProgress) return
    if (!currentItemCompleted) return
    setCompletedItemIds((previous) => {
      if (previous.has(currentItemId)) return previous
      const next = new Set(previous)
      next.add(currentItemId)
      return next
    })
  }, [currentItemCompleted, currentItemId])

  useEffect(() => {
    if (!user?.id || !currentItemId) return

    let cancelled = false
    void supabase
      .from("user_learning_path_item_progress")
      .select("item_id")
      .eq("user_id", user.id)
      .eq("item_id", currentItemId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) {
          setCurrentItemCompleted(initialCurrentItemCompleted)
          return
        }
        setCurrentItemCompleted(!!data)
      })

    return () => {
      cancelled = true
    }
  }, [user?.id, currentItemId, initialCurrentItemCompleted])

  const lessonXpItemIds = useMemo(
    () => items.map((lessonItem) => lessonItem.id),
    [items],
  )

  useEffect(() => {
    const canShowNextCue = currentItemCompleted
    if (!prevItemHref && !canShowNextCue) return

    const EDGE_PX = 96
    const HIDE_DELAY_MS = 220

    const clearPrevHideTimer = () => {
      if (prevArrowHideTimerRef.current) {
        clearTimeout(prevArrowHideTimerRef.current)
        prevArrowHideTimerRef.current = null
      }
    }

    const clearNextHideTimer = () => {
      if (nextArrowHideTimerRef.current) {
        clearTimeout(nextArrowHideTimerRef.current)
        nextArrowHideTimerRef.current = null
      }
    }

    const clearAllHideTimers = () => {
      clearPrevHideTimer()
      clearNextHideTimer()
    }

    const onMove = (e: MouseEvent) => {
      if (window.innerWidth < 768) return

      const w = window.innerWidth
      clearAllHideTimers()

      if (prevItemHref) {
        if (e.clientX < EDGE_PX) {
          setShowPrevItemCue(true)
        } else {
          prevArrowHideTimerRef.current = setTimeout(() => {
            setShowPrevItemCue(false)
            prevArrowHideTimerRef.current = null
          }, HIDE_DELAY_MS)
        }
      }

      if (canShowNextCue) {
        if (e.clientX > w - EDGE_PX) {
          setShowNextItemCue(true)
        } else {
          nextArrowHideTimerRef.current = setTimeout(() => {
            setShowNextItemCue(false)
            nextArrowHideTimerRef.current = null
          }, HIDE_DELAY_MS)
        }
      }
    }

    window.addEventListener("mousemove", onMove, { passive: true })
    return () => {
      clearAllHideTimers()
      window.removeEventListener("mousemove", onMove)
    }
  }, [prevItemHref, currentItemCompleted])

  const progressPercent = Math.round(lessonProgress * 100)
  const progressBar = (
    <div
      role="progressbar"
      aria-label="Progres în lecție"
      aria-valuenow={progressPercent}
      className="h-2.5 w-full overflow-hidden rounded-full bg-[#e5e5e5]"
    >
      <div
        className="h-full rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#7c3aed] transition-[width] duration-200"
        style={{ width: `${lessonProgress * 100}%` }}
      />
    </div>
  )

  const QuitTitle = isMobile ? Drawer.Title : DialogTitle
  const QuitDescription = isMobile ? Drawer.Description : DialogDescription
  const quitContent = (
    <div className="w-full text-center">
      <QuitTitle className="text-xl font-bold text-[#111111]">Vrei să ieși din lecție?</QuitTitle>
      <QuitDescription className="mt-3 text-sm text-[#4d4d4d]">
        Progresul tău este salvat. Poți continua lecția mai târziu.
      </QuitDescription>
      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between text-sm font-semibold text-zinc-800">
          <span>Progres în lecție</span>
          <span className="font-bold tabular-nums text-violet-700">{progressPercent}%</span>
        </div>
        {progressBar}
      </div>
      <div className="mt-6 flex w-full flex-col items-stretch gap-3">
        <button
          type="button"
          onClick={() => setShowQuitDialog(false)}
          className="inline-flex w-full items-center justify-center rounded-full bg-[#2a2a2a] px-6 py-4 text-base font-semibold text-[#f5f4f2] shadow-[0_4px_0_#050505] transition-[transform,box-shadow] hover:translate-y-1 hover:shadow-[0_1px_0_#050505]"
        >
          Continuă să înveți
        </button>
        <button
          type="button"
          onClick={() => {
            setShowQuitDialog(false)
            if (itemNavigation?.requestLessonExit) {
              itemNavigation.requestLessonExit(lessonProgress === 1)
              return
            }
            if (isOnboardingLesson) setIsExitingLesson(true)
            router.push(exitTargetHref)
          }}
          className="text-sm font-medium text-red-500 transition-colors hover:text-red-600"
        >
          Ieși din lecție
        </button>
      </div>
    </div>
  )

  const shell = (
    <>
      <nav
        className={learningPathItemEnterUpClass(
          animateFirstItemEntry,
          0,
          cn(
            "fixed top-0 left-0 right-0 z-[300] flex h-14 items-center justify-between gap-3 border-b border-[#e5e5e5] bg-white px-4 shadow-sm transition-transform duration-300 ease-out sm:px-6",
            mobileChatDisplacesContent && "max-lg:-translate-y-full",
          ),
        )}
      >
        <button
          type="button"
          onClick={() => setShowQuitDialog(true)}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#4d4d4d] transition-colors hover:bg-[#f5f5f5] hover:text-[#111111]"
          aria-label="Înapoi la lecție"
        >
          <X className="h-5 w-5" />
        </button>

        {prevItemHref && !flashcardFlow.isActive && (
          <button
            type="button"
            onClick={() => void navigateToPrevItem()}
            aria-label="Itemul anterior"
            className="-mx-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#7c3aed] active:bg-violet-50 md:hidden"
          >
            <ChevronLeft className="h-6 w-6" strokeWidth={2.25} />
          </button>
        )}

        <div className="flex min-w-0 flex-1 justify-center px-2 sm:px-4">
          <div className="w-full max-w-[240px] sm:max-w-[340px]">
            {progressBar}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {currentItem?.item_type === "problem" && currentItem.problem_id ? (
            <AddToAssignmentButton
              problemId={currentItem.problem_id}
              title={currentItem.title?.trim() || itemTitle || "Exercițiu"}
            />
          ) : null}
          <ReportIssueButton
            sourceType="learning_path_item"
            sourceId={currentItemId}
            sourceMeta={{
              chapterSlug,
              lessonSlug,
              lessonId,
              chapterId: chapterId ?? undefined,
              itemIndex,
              item_type: currentItem?.item_type,
              problem_id: currentItem?.problem_id,
              quiz_question_id: currentItem?.quiz_question_id,
            }}
          />
          {user || isOnboardingLesson ? <LessonXpBadge itemIds={lessonXpItemIds} /> : <span className="text-xs font-bold text-violet-700">Demo</span>}
        </div>
      </nav>

      {prevItemHref && !flashcardFlow.isActive ? (
        <div
          className={cn(
            "pointer-events-none fixed left-0 top-14 z-[250] hidden w-[min(100vw,7rem)] items-center justify-start md:flex",
            /* Align cu zona de citire: fără bara „Continuă”, înălțime până la baza viewport; cu bara fixă jos, scădem ~aceeași rezervă ca padding-ul principalului (6rem). */
            hideBottomCta
              ? "h-[calc(100dvh-3.5rem)]"
              : "h-[calc(100dvh-3.5rem-6rem)]",
          )}
          aria-hidden={!showPrevItemCue}
        >
          <Link
            href={prevItemHref}
            onClick={(event) => {
              if (!itemNavigation || flashcardFlow.isActive) return
              event.preventDefault()
              playClickSound()
              void navigateToPrevItem()
            }}
            className={cn(
              "pointer-events-auto ml-2 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#e8e2ee] bg-white text-[#7c3aed] shadow-[0_8px_24px_rgba(82,44,111,0.12)] transition-[opacity,transform,visibility] duration-200 sm:ml-3 sm:h-14 sm:w-14",
              showPrevItemCue
                ? "visible translate-x-0 opacity-100"
                : "invisible -translate-x-2 opacity-0 pointer-events-none",
            )}
            aria-label="Pasul anterior"
            scroll
          >
            <ChevronLeft className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2.25} />
          </Link>
        </div>
      ) : null}

      {currentItemCompleted && !flashcardFlow.isActive ? (
        <div
          className={cn(
            "pointer-events-none fixed right-0 top-14 z-[250] hidden w-[min(100vw,7rem)] items-center justify-end md:flex",
            lpAiChatDesktopRightInset(insightDesktopOpen),
            hideBottomCta
              ? "h-[calc(100dvh-3.5rem)]"
              : "h-[calc(100dvh-3.5rem-6rem)]",
          )}
          aria-hidden={!showNextItemCue}
        >
          <Link
            href={nextItemHref}
            onClick={(event) => {
              playClickSound()
              if (!itemNavigation) return
              event.preventDefault()
              void navigateToNextItem()
            }}
            className={cn(
              "pointer-events-auto mr-2 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#e8e2ee] bg-white text-[#7c3aed] shadow-[0_8px_24px_rgba(82,44,111,0.12)] transition-[opacity,transform,visibility] duration-200 sm:mr-3 sm:h-14 sm:w-14",
              showNextItemCue
                ? "visible translate-x-0 opacity-100"
                : "invisible translate-x-2 opacity-0 pointer-events-none",
            )}
            aria-label={itemIndex < items.length ? "Pasul următor" : "Înapoi la lecție"}
            scroll
          >
            <ChevronRight className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2.25} />
          </Link>
        </div>
      ) : null}

      <main
        className={cn(
          "relative z-10 min-h-screen bg-[#ffffff] pt-14",
          overflowHidden && "overflow-x-hidden max-lg:overflow-y-auto lg:overflow-hidden",
          lpAiChatDesktopMargin(insightDesktopOpen),
        )}
        style={{
          paddingBottom: mobileChatDisplacesContent
            ? effectiveHideBottomCta
              ? "calc(33.333dvh + max(16px, env(safe-area-inset-bottom, 0px)))"
              : "calc(33.333dvh + 6rem + env(safe-area-inset-bottom, 0px))"
            : effectiveHideBottomCta
              ? "max(16px, env(safe-area-inset-bottom, 0px))"
              : "calc(6rem + env(safe-area-inset-bottom, 0px))",
        }}
      >
        <div
          className={cn(
            "mx-auto w-full",
            edgeToEdge
              ? "max-w-none px-0"
              : cn("px-5 sm:px-8 lg:px-12", !fullWidth && "max-w-5xl"),
          )}
        >
          {itemNavigation ? (
            <LearningPathItemSlideContainer
              itemKey={slideKey}
              direction={slideDirection}
              allowOverflowX={edgeToEdge}
              entryAnimation={animateFirstItemEntry ? "none" : "slide"}
            >
              {flashcardFlow.phase === "offer" ? <LearningPathFlashcardOfferScreen /> : null}
              {flashcardFlow.phase === "session" ? <LearningPathFlashcardSessionScreen /> : null}
              {flashcardFlow.phase === "idle" ? children : null}
            </LearningPathItemSlideContainer>
          ) : (
            children
          )}
        </div>
      </main>

      {!effectiveHideBottomCta && grilaQuestion ? (
        <GrilaLessonBottomCta
          grilaQuestion={grilaQuestion}
          nextItemHref={nextItemHref}
          onContinue={markCompleteForContinue}
          currentItemId={currentItemId}
          lessonId={lessonId}
          isLastItem={isLastItem}
          chapterSlug={chapterSlug}
          lessonSlug={lessonSlug}
          chapterId={chapterId}
          itemTitle={itemTitle}
          animateFirstItemEntry={animateFirstItemEntry}
        />
      ) : !effectiveHideBottomCta ? (
        <div
          className={learningPathItemEnterUpClass(
            animateFirstItemEntry,
            4,
            cn(
              "fixed bottom-0 left-0 right-0 z-[300] border-t-2 border-[#eee7f3] bg-white/95 px-4 pt-4 backdrop-blur-sm sm:px-6",
              lpAiChatDesktopRightInset(insightDesktopOpen),
            ),
          )}
          style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom, 0px))" }}
        >
          <div className="mx-auto flex max-w-5xl justify-center">
            <Link
              href={nextItemHref}
              onClick={(event) => {
                event.preventDefault()
                void continueToNextItem()
              }}
              className="dashboard-start-glow inline-flex w-full max-w-sm items-center justify-center rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#7c3aed] px-4 py-3 text-sm font-semibold text-white shadow-[0_3px_0_#5b21b6] transition-[transform,box-shadow] hover:translate-y-0.5 hover:shadow-[0_1px_0_#5b21b6]"
              style={{ "--start-glow-tint": CTA_GLOW_TINT } as CSSProperties}
            >
              <span className="relative z-[1] inline-flex items-center gap-2">
                Continuă
                <ChevronRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          </div>
        </div>
      ) : effectiveHideBottomCta && !flashcardFlow.isActive ? (
        chrome?.fixedBottomBar
      ) : null}

      {isMobile ? (
        <Drawer.Root open={showQuitDialog} onOpenChange={setShowQuitDialog}>
          <Drawer.Portal>
            <Drawer.Overlay className="fixed inset-0 z-[400] bg-black/45" />
            <Drawer.Content className="fixed inset-x-0 bottom-0 z-[401] mx-auto max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] outline-none">
              <div aria-hidden className="mx-auto mb-5 mt-3 h-1 w-12 rounded-full bg-zinc-400" />
              {quitContent}
            </Drawer.Content>
          </Drawer.Portal>
        </Drawer.Root>
      ) : (
        <Dialog open={showQuitDialog} onOpenChange={setShowQuitDialog}>
          <DialogContent
            hideClose
            className="!z-[401] max-w-sm border-[#e5e5e5] bg-white p-6 shadow-xl"
            style={{ borderRadius: "24px" }}
            overlayClassName="!z-[400] !bg-black/45 backdrop-blur-none"
          >
            {quitContent}
          </DialogContent>
        </Dialog>
      )}

      {isExitingLesson ? <LoadingVideoOverlay zIndex={500} /> : null}
    </>
  )

  return grilaQuestion ? (
    <GrilaLessonProvider question={grilaQuestion}>{shell}</GrilaLessonProvider>
  ) : (
    shell
  )
}

export function LessonItemShell(props: LessonItemShellProps) {
  return (
    <LearningPathItemChromeProvider>
      <LearningPathExplainChatProvider
        currentItemId={props.currentItemId}
        baseAiContext={props.baseAiContext ?? ""}
        isTest={props.isTest}
      >
        <LessonItemShellInner {...props} />
      </LearningPathExplainChatProvider>
    </LearningPathItemChromeProvider>
  )
}

function GrilaLessonBottomCta({
  grilaQuestion,
  nextItemHref,
  onContinue,
  currentItemId,
  lessonId,
  isLastItem,
  chapterSlug,
  lessonSlug,
  chapterId,
  itemTitle,
  animateFirstItemEntry = false,
}: {
  grilaQuestion: QuizQuestion
  nextItemHref: string
  onContinue: () => Promise<void> | void
  currentItemId: string
  lessonId: string
  isLastItem: boolean
  chapterSlug: string
  lessonSlug: string
  chapterId?: string | null
  itemTitle?: string | null
  animateFirstItemEntry?: boolean
}) {
  const explainChat = useLearningPathExplainChat()
  const ctx = useGrilaLesson()
  const { pushHint, registerFailure, resetFailures, consumeStruggledBeforeSuccess } =
    useStuckTrigger({ surface: "invata" })
  const [eloAward, setEloAward] = useState<LearningPathEloAward | null>(null)
  const awardCorrectAnswerElo = useLearningPathCorrectAnswerElo({
    itemId: currentItemId,
    lessonId,
    isLastItem,
  })
  if (!ctx) return null

  const { selectedAnswers, isVerified, isCorrect, verify, reset } = ctx
  const hasAnswer = selectedAnswers.length > 0
  const barState = !isVerified ? "verify" : isCorrect ? "correct" : "incorrect"

  const flashcardBridge = useMemo<LearningPathFlashcardBridge>(
    () => ({
      meta: {
        itemId: currentItemId,
        lessonId,
        chapterId,
        chapterSlug,
        lessonSlug,
        itemType: "grila",
        itemTitle,
      },
      getContext: () =>
        formatGrilaLearningPathContext(grilaQuestion, selectedAnswers, isCorrect),
      consumeStruggledBeforeSuccess,
    }),
    [
      chapterId,
      chapterSlug,
      consumeStruggledBeforeSuccess,
      currentItemId,
      grilaQuestion,
      isCorrect,
      itemTitle,
      lessonId,
      lessonSlug,
      selectedAnswers,
    ]
  )

  useRegisterLearningPathAiContext(
    () => formatGrilaLearningPathContext(grilaQuestion, selectedAnswers, isCorrect),
    [grilaQuestion, selectedAnswers, isCorrect],
  )

  return (
    <ProblemFeedbackBar
      state={barState}
      hasAnswer={hasAnswer}
      nextItemHref={nextItemHref}
      onVerify={() => {
        void verify().then(async (result) => {
          if (result === false) registerFailure()
          if (result === true) {
            fireLearningPathCorrectConfetti()
            const award = await awardCorrectAnswerElo()
            setEloAward(award?.awarded ? award : null)
            resetFailures()
          }
        })
      }}
      onRetry={() => {
        setEloAward(null)
        reset()
      }}
      onContinue={onContinue}
      onExplain={() => {
        pushHint("manual")
        explainChat?.openExplainChat({
          problemStatement: formatGrilaLearningPathContext(
            grilaQuestion,
            selectedAnswers,
            isCorrect
          ),
          problemContextPreamble: "",
          initialUserMessage: LEARNING_PATH_EXPLAIN_INITIAL_PROMPT,
        })
      }}
      eloAward={eloAward}
      flashcardBridge={flashcardBridge}
      containerClassName={learningPathItemEnterUpClass(animateFirstItemEntry, 4)}
      answerSlot={
        <span className="text-sm font-medium text-[#6f657b]">
          Răspunsul se selectează în chenarele de mai sus.
        </span>
      }
    />
  )
}
