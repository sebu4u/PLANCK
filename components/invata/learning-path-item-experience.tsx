"use client"

import { remember } from "@/lib/guest-mode"
import { capturePosthogEvent } from "@/lib/posthog-client"
import { GuestSave } from "@/components/guest-mode"
import { useCallback, useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/auth-provider"
import type { LearningPathItemPayload } from "@/lib/learning-path-item-loader"
import {
  clearLearningPathItemCache,
  fetchLearningPathItemPayload,
  getCachedLearningPathItemPayload,
  prefetchNearbyLearningPathItems,
  setCachedLearningPathItemPayload,
  type LearningPathItemFetchResult,
} from "@/lib/learning-path-item-client-cache"
import { appendLearningPathItemReturnFromLocation } from "@/lib/learning-path-item-return"
import { appendFizicaMapItemQuery } from "@/lib/fizica-map-item-navigation"
import { appendSubjectMapItemQuery } from "@/lib/subject-map/navigation"
import type { SubjectMapAssignmentItemRoute } from "@/lib/subject-map/types"
import { LearningPathItemView } from "@/components/invata/learning-path-item-view"
import { PathKeyEarnedDialog } from "@/components/invata/path-key-earned-dialog"
import { FizicaLessonCompletionScreen } from "@/components/invata/fizica-lesson-completion-screen"
import { LoadingVideoOverlay } from "@/components/loading-video-overlay"
import { computeLearningPathLessonEloTotal } from "@/lib/learning-path-elo"
import type { LearningPathSlideDirection } from "@/components/invata/learning-path-item-slide-container"
import { getFizicaMapHref } from "@/lib/supabase-fizica-learning-map"
import { getSubjectMapHref } from "@/lib/subject-map/navigation"
import { GUEST_DEMO_SIGNUP_PATH, getGuestDemoStatus, markGuestDemoCompleted } from "@/lib/onboarding"
import { endOnboardingLessonHandoff } from "@/lib/onboarding-lesson-handoff"
import { trackFunnelEvent } from "@/lib/funnel-analytics"

interface LearningPathItemExperienceProps {
  initialPayload: LearningPathItemPayload
}

type MapAssignmentItemRoute = SubjectMapAssignmentItemRoute

function buildItemUrl(payload: LearningPathItemPayload): string {
  const base = `${payload.lessonBaseHref}/${payload.itemIndex}`
  let url = base
  if (payload.fizicaMapContext) {
    url = appendFizicaMapItemQuery(url, payload.fizicaMapContext)
  }
  if (payload.subjectMapContext) {
    url = appendSubjectMapItemQuery(url, payload.subjectMapContext)
  }
  return appendLearningPathItemReturnFromLocation(url)
}

function getMapAssignmentItems(payload: LearningPathItemPayload): MapAssignmentItemRoute[] | undefined {
  return payload.fizicaAssignmentItems ?? payload.subjectMapAssignmentItems
}

function isSameItemRoute(
  a: MapAssignmentItemRoute,
  b: MapAssignmentItemRoute,
): boolean {
  return a.chapterSlug === b.chapterSlug && a.lessonSlug === b.lessonSlug && a.itemIndex === b.itemIndex
}

function findMapAssignmentIndex(
  items: MapAssignmentItemRoute[],
  payload: LearningPathItemPayload,
): number {
  return items.findIndex((item) =>
    isSameItemRoute(item, {
      chapterSlug: payload.chapterSlug,
      lessonSlug: payload.lessonSlug,
      itemIndex: payload.itemIndex,
    }),
  )
}

function resolveLessonExitHref(payload: LearningPathItemPayload): string {
  if (payload.isOnboardingLesson) return "/dashboard"
  if (payload.fizicaMapContext) {
    return getFizicaMapHref(
      payload.fizicaMapContext.routeSlug,
      payload.fizicaMapContext.chapterSlug,
    )
  }
  if (payload.subjectMapContext) {
    return getSubjectMapHref(
      payload.subjectMapContext.subject,
      payload.subjectMapContext.routeSlug,
      payload.subjectMapContext.chapterSlug,
    )
  }
  return payload.lessonBaseHref
}

function resolveOnboardingFinishHref(isGuest: boolean): string {
  if (!isGuest) return "/dashboard"
  const status = getGuestDemoStatus()
  if (status === "started" || status === "completed") {
    if (status === "started") markGuestDemoCompleted()
    return GUEST_DEMO_SIGNUP_PATH
  }
  return "/dashboard"
}

function resolveCompletionFinishHref(payload: LearningPathItemPayload, isGuest: boolean): string {
  if (payload.isOnboardingLesson) return resolveOnboardingFinishHref(isGuest)
  if (payload.fizicaMapContext || payload.subjectMapContext) {
    return payload.nextItemHref
  }
  return payload.lessonBaseHref
}

export function LearningPathItemExperience({ initialPayload }: LearningPathItemExperienceProps) {
  const router = useRouter()
  const { user } = useAuth()
  const [payload, setPayload] = useState(initialPayload)
  const [isNavigating, setIsNavigating] = useState(false)
  const [slideDirection, setSlideDirection] = useState<LearningPathSlideDirection>("forward")
  const [demoVisit] = useState(!user && !initialPayload.isOnboardingLesson)
  const [showLessonCompletion, setShowLessonCompletion] = useState(false)
  const [completionExitHref, setCompletionExitHref] = useState<string | null>(null)
  // Masks the brief flash while navigating away from the onboarding lesson's offer step to
  // /dashboard, with the same loading screen used elsewhere (dashboard load, name-save redirect).
  const [isLeavingToDashboard, setIsLeavingToDashboard] = useState(false)
  const lastUserIdRef = useRef<string | null | undefined>(undefined)
  const isPopstateRef = useRef(false)
  const eligibleForFirstItemEntryRef = useRef(initialPayload.itemIndex === 1)
  const [firstItemEntryConsumed, setFirstItemEntryConsumed] = useState(false)
  const sessionCompletedIdsRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    let inner = 0
    const outer = window.requestAnimationFrame(() => {
      inner = window.requestAnimationFrame(() => {
        endOnboardingLessonHandoff()
      })
    })
    return () => {
      window.cancelAnimationFrame(outer)
      window.cancelAnimationFrame(inner)
    }
  }, [])

  const visit = useRef<string | null>(null)
  useEffect(() => {
    if (visit.current === payload.lessonId) return
    visit.current = payload.lessonId
    if (!user && !payload.isOnboardingLesson) capturePosthogEvent("guest_lesson_started", { format: "path", lesson: payload.lessonSlug })
    trackFunnelEvent("lesson_started", {
      format: "path", chapter: payload.chapterSlug, lesson: payload.lessonSlug,
      item_index: payload.itemIndex, resumed: payload.itemIndex > 1,
    })
  }, [payload.lessonId, payload.chapterSlug, payload.lessonSlug, payload.itemIndex])

  const baselineCompletedIdsRef = useRef<Set<string>>(
    new Set(initialPayload.completedItemIdsForLesson ?? []),
  )
  const usesFizicaLessonCompletionScreen = true

  const animateFirstItemEntry =
    eligibleForFirstItemEntryRef.current &&
    !firstItemEntryConsumed &&
    payload.itemIndex === 1

  const openLessonCompletion = useCallback((exitHref: string) => {
    clearLearningPathItemCache()
    setCompletionExitHref(exitHref)
    setShowLessonCompletion(true)
  }, [])

  const recordSessionItemCompletion = useCallback((itemId: string) => {
    if (!itemId) return
    if (baselineCompletedIdsRef.current.has(itemId)) return
    const current = sessionCompletedIdsRef.current
    if (current.has(itemId) || !payload.items.some(item => item.id === itemId)) return
    current.add(itemId)
    if (!user && !payload.isOnboardingLesson) {
      const remaining = payload.items.findIndex(item => !current.has(item.id) && !baselineCompletedIdsRef.current.has(item.id))
      remember("items", itemId, remaining < 0 ? payload.lessonBaseHref : payload.lessonBaseHref + "/" + (remaining + 1) + "?from=lesson")
    }
    const details = { format: "path", chapter: payload.chapterSlug, lesson: payload.lessonSlug }
    trackFunnelEvent("lesson_item_completed", { ...details, item_index: payload.itemIndex })
    if (payload.items.every(item => current.has(item.id) || baselineCompletedIdsRef.current.has(item.id))) {
      if (!user && !payload.isOnboardingLesson) {
        remember("demos", payload.lessonId, payload.lessonBaseHref)
        capturePosthogEvent("guest_lesson_completed", details)
      }
      trackFunnelEvent("lesson_completed", { ...details, items: payload.items.length })
    }
  }, [payload, user])

  const wasCompletedAtSessionStart = useCallback((itemId: string) => {
    return baselineCompletedIdsRef.current.has(itemId)
  }, [])

  const requestLessonExit = useCallback((lessonCompleted: boolean) => {
    const exitHref = resolveLessonExitHref(payload)
    if (lessonCompleted && sessionCompletedIdsRef.current.size > 0) {
      openLessonCompletion(exitHref)
      return
    }
    if (!lessonCompleted) trackFunnelEvent("lesson_exited", {
      format: "path", chapter: payload.chapterSlug, lesson: payload.lessonSlug, item_index: payload.itemIndex,
    })
    clearLearningPathItemCache()
    if (payload.isOnboardingLesson || exitHref === "/dashboard" || exitHref.startsWith("/register")) {
      setIsLeavingToDashboard(true)
    }
    router.push(exitHref)
  }, [openLessonCompletion, payload, router])

  useEffect(() => {
    // New lesson visit → reset session completions; keep only progress already done before entry.
    sessionCompletedIdsRef.current = new Set()
    baselineCompletedIdsRef.current = new Set(payload.completedItemIdsForLesson ?? [])
  }, [payload.lessonId])

  useEffect(() => {
    if (payload.itemIndex !== 1 && eligibleForFirstItemEntryRef.current) {
      setFirstItemEntryConsumed(true)
    }
  }, [payload.itemIndex])

  const syncUrl = useCallback((next: LearningPathItemPayload, mode: "replace" | "push" = "replace") => {
    const url = buildItemUrl(next)
    if (mode === "push") {
      window.history.pushState({ learningPathItemIndex: next.itemIndex }, "", url)
    } else {
      window.history.replaceState({ learningPathItemIndex: next.itemIndex }, "", url)
    }
  }, [])

  const applyPayload = useCallback(
    (next: LearningPathItemPayload, options?: { urlMode?: "replace" | "push"; skipPrefetch?: boolean }) => {
      // Prefetch may precede the previous item's completion. Keep this visit's progress.
      if (demoVisit && !user && next.lessonId === payload.lessonId) {
        const ids = new Set([...baselineCompletedIdsRef.current, ...sessionCompletedIdsRef.current, ...next.completedItemIdsForLesson])
        next = { ...next, completedItemIdsForLesson: [...ids], initialCurrentItemCompleted: ids.has(next.item.id) }
      }
      setCachedLearningPathItemPayload(next)
      setPayload(next)
      if (!isPopstateRef.current) {
        syncUrl(next, options?.urlMode ?? "replace")
      }
      if (!options?.skipPrefetch) {
        prefetchNearbyLearningPathItems(next)
      }
    },
    [syncUrl, demoVisit, user, payload.lessonId],
  )

  const loadItem = useCallback(
    async (
      chapterSlug: string,
      lessonSlug: string,
      itemIndex: number,
      fizicaMapContext: LearningPathItemPayload["fizicaMapContext"],
      subjectMapContext: LearningPathItemPayload["subjectMapContext"],
    ): Promise<LearningPathItemFetchResult> => {
      return fetchLearningPathItemPayload(chapterSlug, lessonSlug, itemIndex, {
        fizicaMapContext,
        subjectMapContext,
      })
    },
    [],
  )

  const goToItem = useCallback(
    async (
      target: MapAssignmentItemRoute,
      options?: { urlMode?: "replace" | "push"; direction?: LearningPathSlideDirection },
    ) => {
      if (
        target.chapterSlug === payload.chapterSlug &&
        target.lessonSlug === payload.lessonSlug &&
        target.itemIndex === payload.itemIndex
      ) {
        return
      }

      setSlideDirection(
        options?.direction ??
          (() => {
            const assignmentItems = getMapAssignmentItems(payload)
            if ((payload.fizicaMapContext || payload.subjectMapContext) && assignmentItems?.length) {
              const fromIndex = findMapAssignmentIndex(assignmentItems, payload)
              const toIndex = assignmentItems.findIndex((item) =>
                isSameItemRoute(item, target),
              )
              return toIndex > fromIndex ? "forward" : "backward"
            }
            return target.itemIndex > payload.itemIndex ? "forward" : "backward"
          })(),
      )

      const cached = getCachedLearningPathItemPayload(
        target.chapterSlug,
        target.lessonSlug,
        target.itemIndex,
        payload.fizicaMapContext,
        payload.subjectMapContext,
      )
      if (cached) {
        applyPayload(cached, { urlMode: options?.urlMode })
        isPopstateRef.current = false
        return
      }

      setIsNavigating(true)
      try {
        const result = await loadItem(
          target.chapterSlug,
          target.lessonSlug,
          target.itemIndex,
          payload.fizicaMapContext,
          payload.subjectMapContext,
        )
        if (result.status === "ok") {
          applyPayload(result.payload, { urlMode: options?.urlMode })
          return
        }
        const fallbackUrl = buildItemUrl({
          ...payload,
          chapterSlug: target.chapterSlug,
          lessonSlug: target.lessonSlug,
          itemIndex: target.itemIndex,
          lessonBaseHref: `/invata/${target.chapterSlug}/${target.lessonSlug}`,
        })
        router.push(fallbackUrl)
      } finally {
        setIsNavigating(false)
        isPopstateRef.current = false
      }
    },
    [applyPayload, loadItem, payload, router],
  )

  const goToItemIndex = useCallback(
    async (
      targetIndex: number,
      options?: { urlMode?: "replace" | "push"; direction?: LearningPathSlideDirection },
    ) => {
      await goToItem(
        {
          chapterSlug: payload.chapterSlug,
          lessonSlug: payload.lessonSlug,
          itemIndex: targetIndex,
        },
        options,
      )
    },
    [goToItem, payload.chapterSlug, payload.lessonSlug],
  )

  const goToNextItem = useCallback(async () => {
    if (payload.isOnboardingLesson && payload.isLastItem) {
      openLessonCompletion(resolveCompletionFinishHref(payload, !user))
      return
    }

    const assignmentItems = getMapAssignmentItems(payload)
    if ((payload.fizicaMapContext || payload.subjectMapContext) && assignmentItems?.length) {
      if (payload.isLastItem) {
        openLessonCompletion(resolveCompletionFinishHref(payload, !user))
        return
      }
      const currentIndex = findMapAssignmentIndex(assignmentItems, payload)
      const nextItem = assignmentItems[currentIndex + 1]
      if (nextItem) {
        await goToItem(nextItem, { urlMode: "push", direction: "forward" })
      }
      return
    }

    if (payload.isLastItem) {
      openLessonCompletion(resolveCompletionFinishHref(payload, !user))
      return
    }
    await goToItemIndex(payload.itemIndex + 1, { urlMode: "push", direction: "forward" })
  }, [goToItem, goToItemIndex, openLessonCompletion, payload, user])

  const dismissLessonCompletion = useCallback((destination?: "/dashboard") => {
    const exitHref =
      destination ??
      completionExitHref ??
      (payload.isOnboardingLesson ? resolveOnboardingFinishHref(!user) : payload.nextItemHref)
    setShowLessonCompletion(false)
    setCompletionExitHref(null)
    if (payload.isOnboardingLesson || exitHref === "/dashboard" || exitHref.startsWith("/register")) {
      setIsLeavingToDashboard(true)
    }
    router.push(exitHref)
  }, [completionExitHref, payload.isOnboardingLesson, payload.nextItemHref, router, user])

  const goToPrevItem = useCallback(async () => {
    const assignmentItems = getMapAssignmentItems(payload)
    if ((payload.fizicaMapContext || payload.subjectMapContext) && assignmentItems?.length) {
      const currentIndex = findMapAssignmentIndex(assignmentItems, payload)
      const prevItem = currentIndex > 0 ? assignmentItems[currentIndex - 1] : null
      if (prevItem) {
        await goToItem(prevItem, { urlMode: "push", direction: "backward" })
      }
      return
    }

    if (payload.itemIndex <= 1) return
    await goToItemIndex(payload.itemIndex - 1, { urlMode: "push", direction: "backward" })
  }, [goToItem, goToItemIndex, payload])

  useEffect(() => {
    setCachedLearningPathItemPayload(initialPayload)
    prefetchNearbyLearningPathItems(initialPayload)
  }, [initialPayload])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" })
  }, [payload.itemIndex, payload.item.id])

  useEffect(() => {
    if (lastUserIdRef.current === undefined) {
      lastUserIdRef.current = user?.id ?? null
      return
    }
    if (lastUserIdRef.current === (user?.id ?? null)) return
    lastUserIdRef.current = user?.id ?? null

    clearLearningPathItemCache()
    void (async () => {
      const refreshed = await loadItem(
        payload.chapterSlug,
        payload.lessonSlug,
        payload.itemIndex,
        payload.fizicaMapContext,
        payload.subjectMapContext,
      )
      if (refreshed.status === "ok") {
        applyPayload(refreshed.payload, { skipPrefetch: false })
      }
    })()
  }, [applyPayload, loadItem, payload.chapterSlug, payload.fizicaMapContext, payload.subjectMapContext, payload.itemIndex, payload.lessonSlug, user?.id])

  useEffect(() => {
    const handlePopState = () => {
      const assignmentItems = getMapAssignmentItems(payload)
      if ((payload.fizicaMapContext || payload.subjectMapContext) && assignmentItems?.length) {
        const targetPath = window.location.pathname
        const targetItem = assignmentItems.find((item) => {
          const itemPath = `/invata/${item.chapterSlug}/${item.lessonSlug}/${item.itemIndex}`
          return targetPath === itemPath
        })
        if (targetItem) {
          isPopstateRef.current = true
          void goToItem(targetItem, { urlMode: "replace" })
        }
        return
      }

      const parts = window.location.pathname.split("/").filter(Boolean)
      if (parts[0] !== "invata" || parts.length < 4) return
      const targetIndex = Number.parseInt(parts[3] ?? "", 10)
      if (!Number.isFinite(targetIndex) || targetIndex < 1) return

      if (targetIndex === payload.itemIndex) return

      isPopstateRef.current = true
      void goToItemIndex(targetIndex, { urlMode: "replace" })
    }

    window.addEventListener("popstate", handlePopState)
    return () => window.removeEventListener("popstate", handlePopState)
  }, [goToItem, goToItemIndex, payload, payload.itemIndex])

  if (isLeavingToDashboard) {
    return <LoadingVideoOverlay zIndex={500} />
  }

  return (
    <>
      <LearningPathItemView
        payload={payload}
        goToNextItem={goToNextItem}
        goToPrevItem={goToPrevItem}
        isNavigating={isNavigating}
        slideDirection={slideDirection}
        usesFizicaLessonCompletionScreen={usesFizicaLessonCompletionScreen}
        animateFirstItemEntry={animateFirstItemEntry}
        requestLessonExit={requestLessonExit}
        recordSessionItemCompletion={recordSessionItemCompletion}
        wasCompletedAtSessionStart={wasCompletedAtSessionStart}
      />
      {showLessonCompletion && demoVisit ? (
        <div className="fixed inset-0 z-[950] grid place-items-center bg-white px-6 text-center">
          <div className="flex flex-col items-center gap-3">
            <h2 className="text-3xl font-bold">Ai terminat lecția demo!</h2>
            <p>Ai parcurs {payload.items.length} itemi. {!user && "Păstrează progresul în contul tău gratuit."}</p>
            <GuestSave reason="path">Salvează progresul</GuestSave>
            <button onClick={() => router.push("/invata?tab=trasee")}>Explorează alte trasee</button>
          </div>
        </div>
      ) : showLessonCompletion ? (
        <FizicaLessonCompletionScreen
          totalElo={
            payload.fizicaLessonTotalElo ??
            payload.subjectMapLessonTotalElo ??
            computeLearningPathLessonEloTotal(payload.items)
          }
          itemIds={payload.items.map((lessonItem) => lessonItem.id)}
          dailyLessonId={payload.dailyLessonAvailable && payload.isLastItem ? payload.lessonId : undefined}
          showOfferPhase={payload.isOnboardingLesson && Boolean(user)}
          onContinue={dismissLessonCompletion}
        />
      ) : null}
      <PathKeyEarnedDialog />
    </>
  )
}
