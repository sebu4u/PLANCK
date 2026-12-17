"use client"

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight, KeyRound, Loader2, Play } from "lucide-react"
import { LessonItemProgressBar } from "@/components/invata/lesson-item-progress-bar"
import { cn } from "@/lib/utils"
import { MOBILE_BOTTOM_NAV_OFFSET_CLASS } from "@/lib/mobile-app-nav"
import {
  getLearningPathChapterTheme,
  type LearningPathChapterTheme,
} from "@/lib/learning-path-chapter-theme"
import {
  getLearningPathChapterNavTitle,
  getLearningPathItemHref,
  getLearningPathLessonHref,
} from "@/lib/learning-path-routes"
import { withDashboardItemReturn } from "@/lib/learning-path-item-return"
import { withChapterIllustration, withLessonIllustration } from "@/lib/learning-path-images"
import { markLearningPathUnlocksChanged } from "@/lib/learning-path-key-events"
import { useAuth } from "@/components/auth-provider"
import { createClient } from "@/lib/supabase/client"
import {
  getCompletedLearningPathItemIdsForUser,
  getLearningPathChapterById,
  getLearningPathLessonsByChapterId,
  getNextIncompleteLearningPathItem,
  LEARNING_PATH_ITEMS_PER_LEVEL,
  type LearningPathChapter,
  type LearningPathLesson,
  type LearningPathLessonItem,
} from "@/lib/supabase-learning-paths"

interface DashboardLearningPathsCarouselProps {
  chapters: LearningPathChapter[]
  lessonsByChapter: Record<string, LearningPathLesson[]>
  startHrefByChapter?: Record<string, string>
  levelByChapter?: Record<string, number>
  hasStartedByChapter?: Record<string, boolean>
  lessonProgressByChapter?: Record<string, { completed: number; total: number }>
  /** Chapters the user already opened with a key. */
  unlockedChapterIds?: string[]
  /** Free accounts see locked paths as „Deblochează”. Paid, admin, and dev stay open. */
  lockPaths?: boolean
}

function getChapterTheme(chapter: Pick<LearningPathChapter, "accent_color">): LearningPathChapterTheme {
  return getLearningPathChapterTheme(chapter.accent_color)
}

function getChapterHref(
  chapter: LearningPathChapter,
  lessons: LearningPathLesson[],
  startHrefByChapter: Record<string, string>
): string {
  const firstLesson = lessons[0]
  const fallbackChapterHref = firstLesson
    ? getLearningPathLessonHref(chapter, firstLesson)
    : "/invata"
  return withDashboardItemReturn(startHrefByChapter[chapter.id] ?? fallbackChapterHref)
}

function LessonPreviewRows({
  chapter,
  lessons: rows,
  variant = "nested",
}: {
  chapter: LearningPathChapter
  lessons: LearningPathLesson[]
  variant?: "nested" | "flat"
}) {
  if (rows.length === 0) {
    return <p className="text-sm text-[#666666]">Lectiile vor aparea in curand.</p>
  }

  const lessons = rows.map((lesson) => withLessonIllustration(chapter, lesson))
  const rowClass =
    variant === "flat"
      ? "flex items-center gap-2.5 py-1"
      : "flex items-center gap-3 rounded-xl border border-[#ececec] bg-[#fafafa] px-3 py-2.5"

  return (
    <div className={variant === "flat" ? "space-y-0" : "space-y-2.5"}>
      {lessons.map((lesson) => (
        <div key={lesson.id} className={rowClass}>
          {lesson.image_url ? (
            variant === "flat" ? (
              <MobileAspectImage
                src={lesson.image_url}
                alt={lesson.title}
                frameClassName={cn(MOBILE_LESSON_THUMB_CLASS, "rounded-lg")}
              />
            ) : (
              <img
                src={lesson.image_url}
                alt={lesson.title}
                className="h-9 w-9 rounded-lg object-cover"
                loading="lazy"
                draggable={false}
              />
            )
          ) : (
            <div
              className={cn(
                "flex items-center justify-center rounded-lg bg-[#f1f1f1] text-[#888888]",
                variant === "flat" ? MOBILE_LESSON_THUMB_CLASS : "h-9 w-9"
              )}
            >
              <Play className="h-4 w-4" />
            </div>
          )}
          <p className="line-clamp-2 text-sm font-medium text-[#2a2a2a]">{lesson.title}</p>
          <span className="ml-auto h-3 w-3 shrink-0 rounded-full bg-[#ddd]" />
        </div>
      ))}
    </div>
  )
}

const MOBILE_ICON_SLOT_WIDTH_REM = 13
/** Extra space beside the focused edge neighbor so first/last icons sit visually centered. */
const MOBILE_EDGE_NEIGHBOR_GAP_REM = 2
/** Fixed 1:1 frame so layout does not shift between chapters or focus states. */
const MOBILE_CHAPTER_ICON_ROW_HEIGHT_CLASS = "h-60"
const MOBILE_CHAPTER_ICON_FOCUSED_CLASS = "h-56 w-56"
const MOBILE_CHAPTER_ICON_PEEK_CLASS = "h-36 w-36"
const MOBILE_LESSON_THUMB_CLASS = "h-9 w-9 shrink-0 aspect-square"

const MOBILE_EDGE_INSET_STYLE = `calc(50% - ${MOBILE_ICON_SLOT_WIDTH_REM / 2}rem)`

function getFixedSlideGapAfterRem(slideIndex: number, count: number) {
  if (count <= 1) return 0
  if (slideIndex === 0) return MOBILE_EDGE_NEIGHBOR_GAP_REM
  if (count > 2 && slideIndex === count - 2) return MOBILE_EDGE_NEIGHBOR_GAP_REM
  return 0
}

function MobileAspectImage({
  src,
  alt,
  frameClassName,
  imageClassName,
}: {
  src: string
  alt: string
  frameClassName: string
  imageClassName?: string
}) {
  return (
    <div className={cn("relative aspect-square", frameClassName)}>
      <img
        src={src}
        alt={alt}
        className={cn("absolute inset-0 h-full w-full object-contain", imageClassName)}
        loading="lazy"
        draggable={false}
      />
    </div>
  )
}

function isCarouselInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false
  return Boolean(target.closest("a, button, input, textarea, select, label"))
}

function StartContinueButton({
  href,
  hasStarted,
  locked = false,
  colors,
  className,
  isLoading = false,
  onContinue,
}: {
  href: string
  hasStarted: boolean
  locked?: boolean
  colors: LearningPathChapterTheme
  className?: string
  isLoading?: boolean
  onContinue: (href: string) => void
}) {
  return (
    <button
      type="button"
      aria-busy={isLoading}
      className={cn(
        "dashboard-start-glow mt-4 inline-flex w-full items-center justify-center rounded-full px-4 py-3 text-sm font-semibold text-white shadow-[0_4px_0_var(--lp-accent-dark)] transition-[transform,box-shadow,opacity] hover:translate-y-0.5 hover:shadow-[0_2px_0_var(--lp-accent-dark)] active:translate-y-0.5 active:shadow-[0_2px_0_var(--lp-accent-dark)] md:min-h-12 md:py-4",
        isLoading && "pointer-events-none opacity-70",
        className
      )}
      style={
        {
          "--lp-accent-light": colors.accentLight,
          "--lp-accent": colors.accent,
          "--lp-accent-dark": colors.accentDark,
          "--start-glow-tint": colors.buttonGlowTint,
          backgroundImage: "linear-gradient(to right, var(--lp-accent-light), var(--lp-accent))",
        } as CSSProperties
      }
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation()
        if (isLoading) return
        onContinue(href)
      }}
    >
      <span className="relative z-[1] inline-flex items-center justify-center gap-2">
        {isLoading ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden />
        ) : (
          <>
            {locked ? "Deblochează" : hasStarted ? "Continuă" : "Start"}
            {locked ? <KeyRound className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
          </>
        )}
      </span>
    </button>
  )
}

interface PathLessonCard {
  lesson: LearningPathLesson
  items: LearningPathLessonItem[]
  completedItemIds: string[]
}

function lessonCardLevel(card: PathLessonCard): number {
  const next = getNextIncompleteLearningPathItem(card.items, card.completedItemIds)
  if (!next) {
    return card.items.length > 0
      ? Math.max(1, Math.ceil(card.items.length / LEARNING_PATH_ITEMS_PER_LEVEL))
      : 1
  }
  const index = Math.max(card.items.findIndex((item) => item.id === next.id), 0)
  return Math.floor(index / LEARNING_PATH_ITEMS_PER_LEVEL) + 1
}

function lessonCardHref(chapter: LearningPathChapter, card: PathLessonCard): string {
  const next = getNextIncompleteLearningPathItem(card.items, card.completedItemIds)
  const index = next ? card.items.findIndex((item) => item.id === next.id) : 0
  const href = next
    ? getLearningPathItemHref(chapter, card.lesson, Math.max(index, 0))
    : getLearningPathLessonHref(chapter, card.lesson)
  return withDashboardItemReturn(href)
}

export function DashboardStartedPathCard({
  chapters,
  hasStartedByChapter = {},
}: DashboardLearningPathsCarouselProps) {
  const router = useRouter()
  const { user } = useAuth()
  const [continueLoadingHref, setContinueLoadingHref] = useState<string | null>(null)
  const [pathChapter, setPathChapter] = useState<LearningPathChapter | null>(null)
  const [lessonCards, setLessonCards] = useState<PathLessonCard[]>([])
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null)

  const startedFallbackId =
    chapters.find((chapter) => hasStartedByChapter[chapter.id])?.id ?? chapters[0]?.id ?? null

  useEffect(() => {
    if (!user?.id) {
      setPathChapter(chapters.find((chapter) => chapter.id === startedFallbackId) ?? chapters[0] ?? null)
      return
    }

    let cancelled = false
    const supabase = createClient()

    void supabase
      .from("user_learning_path_unlocks")
      .select("chapter_id, unlocked_at")
      .eq("user_id", user.id)
      .order("unlocked_at", { ascending: false })
      .then(async ({ data }) => {
        if (cancelled) return
        const unlockedIds = (data ?? [])
          .map((row) => (typeof row.chapter_id === "string" ? row.chapter_id : ""))
          .filter(Boolean)
        const pathId =
          unlockedIds.find((id) => hasStartedByChapter[id]) ??
          unlockedIds[0] ??
          startedFallbackId
        if (!pathId) {
          setPathChapter(null)
          return
        }
        const known = chapters.find((chapter) => chapter.id === pathId) ?? null
        if (known) {
          setPathChapter(known)
          return
        }
        const loaded = await getLearningPathChapterById(pathId, supabase)
        if (!cancelled) setPathChapter(loaded ? withChapterIllustration(loaded) : null)
      })

    return () => {
      cancelled = true
    }
  }, [chapters, hasStartedByChapter, startedFallbackId, user?.id])

  useEffect(() => {
    if (!pathChapter || !user?.id) {
      setLessonCards([])
      return
    }

    let cancelled = false
    const supabase = createClient()

    void (async () => {
      const lessons = await getLearningPathLessonsByChapterId(pathChapter.id, supabase)
      if (cancelled) return
      const lessonIds = lessons.map((lesson) => lesson.id)
      const { data: itemRows } = lessonIds.length
        ? await supabase
            .from("learning_path_lesson_items")
            .select("*")
            .in("lesson_id", lessonIds)
            .eq("is_active", true)
            .order("order_index")
        : { data: [] }
      const items = (itemRows ?? []) as LearningPathLessonItem[]
      const completed = new Set(
        await getCompletedLearningPathItemIdsForUser(
          supabase,
          user.id,
          items.map((item) => item.id),
        ),
      )
      if (cancelled) return
      const cards = lessons.map((lesson) => {
        const lessonItems = items.filter((item) => item.lesson_id === lesson.id)
        return {
          lesson: withLessonIllustration(pathChapter, lesson),
          items: lessonItems,
          completedItemIds: lessonItems.filter((item) => completed.has(item.id)).map((item) => item.id),
        }
      })
      setLessonCards(cards)
      setSelectedLessonId((current) => {
        if (current && cards.some((card) => card.lesson.id === current)) return current
        const resume = cards.find((card) => getNextIncompleteLearningPathItem(card.items, card.completedItemIds))
        return resume?.lesson.id ?? cards[0]?.lesson.id ?? null
      })
    })()

    return () => {
      cancelled = true
    }
  }, [pathChapter, user?.id])

  const selectedCard =
    lessonCards.find((card) => card.lesson.id === selectedLessonId) ?? lessonCards[0] ?? null
  const colors = pathChapter ? getChapterTheme(pathChapter) : getLearningPathChapterTheme(null)
  const href = pathChapter && selectedCard
    ? lessonCardHref(pathChapter, selectedCard)
    : pathChapter
      ? withDashboardItemReturn(getChapterHref(pathChapter, [], {}))
      : "/invata"
  const hasStarted = selectedCard
    ? selectedCard.completedItemIds.length > 0 || lessonCards.some((card) => card.completedItemIds.length > 0)
    : false
  const level = selectedCard ? lessonCardLevel(selectedCard) : 1
  const lessonProgress = selectedCard
    ? { completed: selectedCard.completedItemIds.length, total: selectedCard.items.length }
    : { completed: 0, total: 0 }
  const displayTitle = selectedCard?.lesson.title ?? pathChapter?.title ?? ""
  const displayIcon = selectedCard?.lesson.image_url || pathChapter?.icon_url || null

  const handleContinueClick = useCallback(
    (nextHref: string) => {
      if (continueLoadingHref) return
      setContinueLoadingHref(nextHref)
      router.prefetch(nextHref)
      router.push(nextHref)
    },
    [continueLoadingHref, router],
  )

  if (!pathChapter) {
    return (
      <div className="flex h-full items-center rounded-3xl border border-[#e5e5e5] bg-white p-5">
        <p className="text-lg font-semibold text-[#171717]">Learning paths indisponibile momentan.</p>
      </div>
    )
  }

  return (
    <article
      className="flex h-full min-h-0 flex-col overflow-hidden rounded-3xl border-2 bg-white p-4 sm:p-5"
      style={{ borderColor: colors.accentMutedBorder, boxShadow: colors.accentShadow }}
    >
      <p className="shrink-0 text-[11px] font-bold uppercase tracking-[0.14em] text-[#9aa0b4]">
        Continuă traseul
      </p>
      <div className="mt-2 flex min-h-0 flex-1 items-center gap-3 sm:gap-4">
        <div className="flex h-full max-h-28 min-h-14 w-[28%] max-w-[8rem] shrink-0 items-center justify-center">
          {displayIcon ? (
            <img
              src={displayIcon}
              alt=""
              className="max-h-full max-w-full object-contain"
              loading="lazy"
              draggable={false}
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-[#f3f3f3] text-[#737373]">
              <BookOpen className="h-8 w-8" />
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center">
          <h3 className="line-clamp-2 text-lg font-bold leading-tight text-[#111111] sm:text-xl">
            {displayTitle}
          </h3>
          <p
            className="mt-1 text-xs font-semibold uppercase tracking-[0.16em] sm:text-sm"
            style={{ color: colors.accent }}
          >
            LEVEL {level}
          </p>
          <LessonItemProgressBar
            completed={lessonProgress.completed}
            total={lessonProgress.total}
            minPercent={6}
            accentColor={colors.accent}
            className="mt-3 w-full max-w-[16rem]"
          />
        </div>
      </div>
      <div className="mt-3 flex shrink-0 items-center gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {lessonCards.map((card) => {
            const isSelected = card.lesson.id === selectedCard?.lesson.id
            return (
              <button
                key={card.lesson.id}
                type="button"
                aria-label={card.lesson.title}
                aria-pressed={isSelected}
                onClick={() => setSelectedLessonId(card.lesson.id)}
                className={cn(
                  "flex h-16 w-[4.75rem] shrink-0 items-center justify-center rounded-2xl border-2 bg-white p-2 transition-all",
                  isSelected ? undefined : "border-[#e5e5e5] hover:border-[#cfcfcf]",
                )}
                style={
                  isSelected
                    ? {
                        borderColor: colors.accent,
                        boxShadow: `0 0 0 2px ${colors.accentRing}, 0 4px 10px rgba(0,0,0,0.05)`,
                      }
                    : undefined
                }
              >
                {card.lesson.image_url || pathChapter.icon_url ? (
                  <img
                    src={card.lesson.image_url || pathChapter.icon_url || ""}
                    alt=""
                    className="h-full w-full object-contain"
                    loading="lazy"
                    draggable={false}
                  />
                ) : (
                  <BookOpen className="h-6 w-6" style={{ color: colors.accent }} />
                )}
              </button>
            )
          })}
        </div>
        <StartContinueButton
          href={href}
          hasStarted={hasStarted}
          colors={colors}
          className="!mt-0 !w-auto shrink-0 !px-5 !py-2.5 md:!min-h-0 md:!w-auto md:!py-2.5"
          isLoading={continueLoadingHref === href}
          onContinue={handleContinueClick}
        />
      </div>
    </article>
  )
}

export function DashboardLearningPathsCarousel({
  chapters,
  lessonsByChapter,
  startHrefByChapter = {},
  levelByChapter = {},
  hasStartedByChapter = {},
  lessonProgressByChapter = {},
  unlockedChapterIds = [],
  lockPaths = false,
}: DashboardLearningPathsCarouselProps) {
  const router = useRouter()
  const [activeIndex, setActiveIndex] = useState(0)
  const [continueLoadingHref, setContinueLoadingHref] = useState<string | null>(null)
  const [unlockError, setUnlockError] = useState<string | null>(null)
  const [dragOffset, setDragOffset] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const dragStartRef = useRef(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const mobileScrollRef = useRef<HTMLDivElement>(null)
  const mobileSlideRefs = useRef<(HTMLDivElement | null)[]>([])
  const mobileScrollRafRef = useRef(0)
  const mobileScrollEndTimerRef = useRef(0)
  const isMobileScrollSyncingRef = useRef(false)
  const scrollGestureStartIndexRef = useRef(0)
  const activeIndexRef = useRef(0)

  const count = chapters.length
  const activeChapter = chapters[activeIndex]
  const activeLessons = activeChapter ? lessonsByChapter[activeChapter.id] || [] : []
  const activeColors = activeChapter
    ? getChapterTheme(activeChapter)
    : getLearningPathChapterTheme(null)
  const unlockedIdSet = useMemo(() => new Set(unlockedChapterIds), [unlockedChapterIds])
  const isChapterLocked = useCallback(
    (chapterId: string) => lockPaths && !unlockedIdSet.has(chapterId),
    [lockPaths, unlockedIdSet],
  )
  const activeHasStarted = activeChapter
    ? (hasStartedByChapter[activeChapter.id] ?? false)
    : false
  const activeLocked = activeChapter ? isChapterLocked(activeChapter.id) : false
  const activeHref = activeChapter
    ? getChapterHref(activeChapter, activeLessons, startHrefByChapter)
    : "/invata"

  const activeLevel = activeChapter ? (levelByChapter[activeChapter.id] ?? 1) : 1
  activeIndexRef.current = activeIndex

  useEffect(() => {
    setContinueLoadingHref(null)
    setUnlockError(null)
  }, [activeIndex, activeHref])

  const handleContinueClick = useCallback(
    (href: string, chapterId?: string) => {
      if (continueLoadingHref) return

      const locked = chapterId ? isChapterLocked(chapterId) : false
      if (!locked) {
        setContinueLoadingHref(href)
        router.prefetch(href)
        router.push(href)
        return
      }

      setContinueLoadingHref(href)
      setUnlockError(null)
      void (async () => {
        try {
          const response = await fetch("/api/learning-path/unlock", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify({ chapterId, includeStart: true }),
          })
          const data = (await response.json().catch(() => ({}))) as {
            error?: string
            firstItemHref?: string | null
          }
          if (!response.ok) {
            setContinueLoadingHref(null)
            setUnlockError(
              response.status === 403
                ? "Nu ai nicio cheie liberă. Termină un traseu 100% ca să primești una."
                : data.error || "Nu am putut debloca traseul.",
            )
            return
          }
          markLearningPathUnlocksChanged()
          const nextHref =
            typeof data.firstItemHref === "string" && data.firstItemHref.trim()
              ? withDashboardItemReturn(data.firstItemHref.trim())
              : href
          router.prefetch(nextHref)
          router.push(nextHref)
        } catch {
          setContinueLoadingHref(null)
          setUnlockError("Conexiunea a eșuat. Încearcă din nou.")
        }
      })()
    },
    [continueLoadingHref, isChapterLocked, router],
  )

  const getClosestIndexFromScroll = useCallback(() => {
    const root = mobileScrollRef.current
    if (!root || count === 0) return 0

    const centerX = root.scrollLeft + root.clientWidth / 2
    let closestIndex = 0
    let closestDistance = Infinity

    mobileSlideRefs.current.forEach((slide, index) => {
      if (!slide) return
      const slideCenter = slide.offsetLeft + slide.offsetWidth / 2
      const distance = Math.abs(slideCenter - centerX)
      if (distance < closestDistance) {
        closestDistance = distance
        closestIndex = index
      }
    })

    return closestIndex
  }, [count])

  const clampToAdjacentIndex = useCallback((candidate: number, start: number) => {
    if (candidate === start) return start
    const direction = candidate > start ? 1 : -1
    return Math.max(0, Math.min(count - 1, start + direction))
  }, [count])

  const scrollToIndex = useCallback((index: number, behavior: ScrollBehavior = "smooth") => {
    const slide = mobileSlideRefs.current[index]
    if (!slide || slide.offsetParent === null) return

    isMobileScrollSyncingRef.current = true
    slide.scrollIntoView({ behavior, inline: "center", block: "nearest" })
    window.setTimeout(() => {
      isMobileScrollSyncingRef.current = false
    }, behavior === "instant" ? 0 : 450)
  }, [])

  const finalizeMobileScroll = useCallback(() => {
    if (isMobileScrollSyncingRef.current) return

    const closestIndex = getClosestIndexFromScroll()
    const startIndex = scrollGestureStartIndexRef.current
    const targetIndex =
      Math.abs(closestIndex - startIndex) > 1
        ? clampToAdjacentIndex(closestIndex, startIndex)
        : closestIndex

    scrollGestureStartIndexRef.current = targetIndex
    setActiveIndex(targetIndex)

    if (targetIndex !== closestIndex) {
      scrollToIndex(targetIndex, "smooth")
    }
  }, [clampToAdjacentIndex, getClosestIndexFromScroll, scrollToIndex])

  const onMobileScrollGestureStart = useCallback(() => {
    if (isMobileScrollSyncingRef.current) return
    scrollGestureStartIndexRef.current = activeIndexRef.current
  }, [])

  const updateFocusedIndexFromScroll = useCallback(() => {
    if (isMobileScrollSyncingRef.current) return

    const closestIndex = getClosestIndexFromScroll()
    const startIndex = scrollGestureStartIndexRef.current
    const nextIndex =
      Math.abs(closestIndex - startIndex) > 1
        ? clampToAdjacentIndex(closestIndex, startIndex)
        : closestIndex

    setActiveIndex((prev) => (prev === nextIndex ? prev : nextIndex))
  }, [clampToAdjacentIndex, getClosestIndexFromScroll])

  const onMobileScroll = useCallback(() => {
    if (mobileScrollRafRef.current) return
    mobileScrollRafRef.current = requestAnimationFrame(() => {
      mobileScrollRafRef.current = 0
      updateFocusedIndexFromScroll()

      if (isMobileScrollSyncingRef.current) return

      window.clearTimeout(mobileScrollEndTimerRef.current)
      mobileScrollEndTimerRef.current = window.setTimeout(finalizeMobileScroll, 120)
    })
  }, [finalizeMobileScroll, updateFocusedIndexFromScroll])

  const goTo = useCallback(
    (index: number, behavior: ScrollBehavior = "smooth") => {
      if (count === 0) return
      const nextIndex = ((index % count) + count) % count
      scrollGestureStartIndexRef.current = nextIndex
      setActiveIndex(nextIndex)
      scrollToIndex(nextIndex, behavior)
    },
    [count, scrollToIndex]
  )

  const goNext = useCallback(() => goTo(activeIndex + 1), [activeIndex, goTo])
  const goPrev = useCallback(() => goTo(activeIndex - 1), [activeIndex, goTo])

  const onPointerDown = (e: React.PointerEvent) => {
    if (isCarouselInteractiveTarget(e.target)) return

    setIsDragging(true)
    dragStartRef.current = e.clientX
    setDragOffset(0)
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
  }

  const onPointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return
    setDragOffset(e.clientX - dragStartRef.current)
  }

  const onPointerUp = () => {
    if (!isDragging) return
    setIsDragging(false)

    if (Math.abs(dragOffset) > 60) {
      if (dragOffset < 0) goNext()
      else goPrev()
    }

    setDragOffset(0)
  }

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") goNext()
      if (e.key === "ArrowLeft") goPrev()
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [goNext, goPrev])

  useEffect(() => {
    if (activeIndex >= count && count > 0) {
      setActiveIndex(0)
    }
  }, [activeIndex, count])

  useEffect(() => {
    mobileSlideRefs.current = mobileSlideRefs.current.slice(0, count)
  }, [count])

  useEffect(() => {
    if (count === 0) return
    scrollGestureStartIndexRef.current = 0
    const frame = requestAnimationFrame(() => scrollToIndex(0, "instant"))
    return () => cancelAnimationFrame(frame)
  }, [count, scrollToIndex])

  useEffect(() => {
    return () => {
      window.clearTimeout(mobileScrollEndTimerRef.current)
    }
  }, [])

  if (!count) {
    return (
      <div className="rounded-3xl border border-[#e5e5e5] bg-white p-6 shadow-[0_12px_30px_rgba(0,0,0,0.03)] md:shadow-[0_8px_20px_rgba(0,0,0,0.02)]">
        <p className="text-xl font-semibold text-[#171717]">Learning paths indisponibile momentan.</p>
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col items-center gap-2 md:gap-0">
      {/* Mobile: hero swipe + fixed bottom card */}
      <div className="relative flex h-full min-h-0 w-full flex-col overflow-hidden md:hidden">
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden px-4 pt-1 pb-[200px]">
          {activeChapter ? (
            <div className="w-full text-center transition-opacity duration-200">
              <h2 className="text-[1.75rem] font-bold leading-tight tracking-tight text-[#111111]">
                {getLearningPathChapterNavTitle(activeChapter)}
              </h2>
              <p
                className="mt-1 text-sm font-semibold uppercase tracking-[0.16em]"
                style={{ color: activeColors.accent }}
              >
                LEVEL {activeLevel}
              </p>
            </div>
          ) : null}

          <div
            ref={mobileScrollRef}
            className={cn(
              "-mx-4 mt-4 flex w-[calc(100%+2rem)] snap-x snap-mandatory overflow-x-auto overscroll-x-contain scroll-smooth scrollbar-hide",
              MOBILE_CHAPTER_ICON_ROW_HEIGHT_CLASS
            )}
            onScroll={onMobileScroll}
            onTouchStart={onMobileScrollGestureStart}
            onPointerDown={onMobileScrollGestureStart}
          >
            <div aria-hidden className="shrink-0" style={{ width: MOBILE_EDGE_INSET_STYLE }} />

            {chapters.map((chapter, index) => {
              const isFocused = activeIndex === index
              const gapAfterRem = getFixedSlideGapAfterRem(index, count)

              return (
                <div
                  key={chapter.id}
                  ref={(el) => {
                    mobileSlideRefs.current[index] = el
                  }}
                  className={cn(
                    "flex shrink-0 snap-center snap-always items-center justify-center",
                    MOBILE_CHAPTER_ICON_ROW_HEIGHT_CLASS
                  )}
                  style={{
                    width: `${MOBILE_ICON_SLOT_WIDTH_REM}rem`,
                    marginRight: gapAfterRem > 0 ? `${gapAfterRem}rem` : undefined,
                  }}
                >
                  {chapter.icon_url && Math.abs(index - activeIndex) <= 1 ? (
                    <MobileAspectImage
                      src={chapter.icon_url}
                      alt={chapter.title}
                      frameClassName={cn(
                        isFocused
                          ? MOBILE_CHAPTER_ICON_FOCUSED_CLASS
                          : cn(MOBILE_CHAPTER_ICON_PEEK_CLASS, "opacity-40 transition-opacity duration-200")
                      )}
                    />
                  ) : chapter.icon_url ? (
                    <div
                      aria-hidden
                      className={cn(
                        "relative aspect-square",
                        isFocused
                          ? MOBILE_CHAPTER_ICON_FOCUSED_CLASS
                          : cn(MOBILE_CHAPTER_ICON_PEEK_CLASS, "opacity-40 transition-opacity duration-200")
                      )}
                    />
                  ) : (
                    <div
                      className={cn(
                        "flex aspect-square items-center justify-center rounded-xl bg-[#f3f3f3] text-[#737373]",
                        isFocused ? MOBILE_CHAPTER_ICON_FOCUSED_CLASS : cn(MOBILE_CHAPTER_ICON_PEEK_CLASS, "opacity-40 transition-opacity duration-200")
                      )}
                    >
                      <BookOpen className={cn(isFocused ? "h-20 w-20" : "h-14 w-14")} />
                    </div>
                  )}
                </div>
              )
            })}

            <div aria-hidden className="shrink-0" style={{ width: MOBILE_EDGE_INSET_STYLE }} />
          </div>

          {count > 1 ? (
            <div className="mt-6 flex items-center gap-[5px]" aria-hidden>
              {chapters.map((chapter, index) => (
                <span
                  key={chapter.id}
                  className={cn(
                    "h-[5px] w-[5px] rounded-full",
                    activeIndex === index ? undefined : "bg-[#d4d4d4]"
                  )}
                  style={
                    activeIndex === index ? { backgroundColor: activeColors.accent } : undefined
                  }
                />
              ))}
            </div>
          ) : null}
        </div>

        {activeChapter ? (
          <div
            className={cn(
              "fixed inset-x-0 z-20 px-4 pb-4",
              MOBILE_BOTTOM_NAV_OFFSET_CLASS
            )}
          >
            <article className="rounded-3xl border-2 border-[#d1d5db] bg-white px-4 py-3">
              <LessonPreviewRows chapter={activeChapter} lessons={activeLessons} variant="flat" />
              <StartContinueButton
                href={activeHref}
                hasStarted={activeHasStarted}
                locked={activeLocked}
                colors={activeColors}
                className="!mt-2.5 !py-2.5"
                isLoading={continueLoadingHref === activeHref}
                onContinue={(href) => handleContinueClick(href, activeChapter.id)}
              />
              {unlockError ? (
                <p className="mt-2 text-center text-xs font-medium text-red-600">{unlockError}</p>
              ) : null}
            </article>
          </div>
        ) : null}
      </div>

      {/* Desktop: stacked carousel */}
      <div
        ref={containerRef}
        className="relative hidden w-full select-none overflow-visible md:block"
        style={{ height: 500 }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {chapters.map((chapter, index) => {
          const chapterLessons = lessonsByChapter[chapter.id] || []
          const chapterHref = getChapterHref(chapter, chapterLessons, startHrefByChapter)
          const currentLevel = levelByChapter[chapter.id] ?? 1
          const hasStarted = hasStartedByChapter[chapter.id] ?? false
          const locked = isChapterLocked(chapter.id)
          const lessonProgress = lessonProgressByChapter[chapter.id] ?? {
            completed: 0,
            total: 0,
          }
          const currentLesson = chapterLessons[0] ? [chapterLessons[0]] : []
          const isContinueLoading = continueLoadingHref === chapterHref

          const offset = (index - activeIndex + count) % count
          const normalizedOffset = offset > Math.floor(count / 2) ? offset - count : offset

          const isActive = normalizedOffset === 0
          const absOffset = Math.abs(normalizedOffset)
          const sign = normalizedOffset > 0 ? 1 : -1

          const scale = isActive ? 1 : Math.max(0.88, 1 - absOffset * 0.06)
          const translateX = isActive ? dragOffset * 0.5 : sign * absOffset * 40
          const translateY = absOffset * 6
          const rotate = isActive ? 0 : sign * absOffset * 2
          const zIndex = 10 - absOffset
          const cardOpacity = absOffset > 2 ? 0 : absOffset === 0 ? 1 : 0.65

          const colors = getChapterTheme(chapter)

          return (
            <article
              key={chapter.id}
              className={cn(
                "absolute rounded-3xl border-2 bg-white p-5 sm:p-6 transition-all",
                isDragging ? "duration-0" : "duration-300 ease-out",
                isActive ? undefined : "border-[#e5e5e5] shadow-[0_2px_12px_rgba(0,0,0,0.03)]"
              )}
              style={{
                left: 24,
                right: 24,
                top: 0,
                zIndex,
                opacity: cardOpacity,
                transform: `translateX(${translateX}px) translateY(${translateY}px) rotate(${rotate}deg) scale(${scale})`,
                transformOrigin: "center top",
                pointerEvents: isActive ? "auto" : "none",
                ...(isActive
                  ? { borderColor: colors.accentMutedBorder, boxShadow: colors.accentShadow }
                  : {}),
              }}
            >
              <h3 className="text-center text-2xl font-bold leading-tight text-[#111111] sm:text-3xl">
                {chapter.title}
              </h3>
              <p
                className="mt-1 text-center text-sm font-semibold uppercase tracking-[0.16em]"
                style={{ color: colors.accent }}
              >
                LEVEL {currentLevel}
              </p>

              <div className="mt-4 flex justify-center">
                {chapter.icon_url && absOffset <= 1 ? (
                  <button
                    type="button"
                    aria-label={locked ? "Deblochează" : hasStarted ? "Continuă" : "Start"}
                    aria-busy={isContinueLoading}
                    disabled={isContinueLoading}
                    className={cn(
                      "cursor-pointer rounded-xl transition-opacity hover:opacity-90",
                      isContinueLoading && "pointer-events-none cursor-wait opacity-70",
                    )}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation()
                      if (isContinueLoading) return
                      handleContinueClick(chapterHref, chapter.id)
                    }}
                  >
                    <img
                      src={chapter.icon_url}
                      alt={chapter.title}
                      className="h-40 w-40 object-contain"
                      loading="lazy"
                      draggable={false}
                    />
                  </button>
                ) : chapter.icon_url ? (
                  <div aria-hidden className="h-40 w-40" />
                ) : (
                  <button
                    type="button"
                    aria-label={locked ? "Deblochează" : hasStarted ? "Continuă" : "Start"}
                    aria-busy={isContinueLoading}
                    disabled={isContinueLoading}
                    className={cn(
                      "flex h-40 w-40 cursor-pointer items-center justify-center rounded-xl bg-[#f3f3f3] text-[#737373] transition-opacity hover:opacity-90",
                      isContinueLoading && "pointer-events-none cursor-wait opacity-70",
                    )}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation()
                      if (isContinueLoading) return
                      handleContinueClick(chapterHref, chapter.id)
                    }}
                  >
                    <BookOpen className="h-14 w-14" />
                  </button>
                )}
              </div>

              <div className="mt-4">
                <LessonItemProgressBar
                  completed={lessonProgress.completed}
                  total={lessonProgress.total}
                  minPercent={6}
                  accentColor={colors.accent}
                  className="mx-auto w-[58%]"
                />
                <div className="mt-2.5">
                  <LessonPreviewRows chapter={chapter} lessons={currentLesson} />
                </div>
              </div>

              <StartContinueButton
                href={chapterHref}
                hasStarted={hasStarted}
                locked={locked}
                colors={colors}
                isLoading={isContinueLoading}
                onContinue={(href) => handleContinueClick(href, chapter.id)}
              />
              {isActive && unlockError ? (
                <p className="mt-2 text-center text-xs font-medium text-red-600">{unlockError}</p>
              ) : null}
            </article>
          )
        })}
      </div>

      {count > 1 && (
        <div className="hidden items-center gap-4 md:-mt-5 md:flex">
          <button
            type="button"
            aria-label="Previous learning path"
            onClick={goPrev}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#e0e0e0] bg-white text-[#666] transition-colors hover:border-[#bbb] hover:text-[#333]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-2">
            {chapters.map((chapter, index) => {
              const colors = getChapterTheme(chapter)
              const isSelected = activeIndex === index
              return (
                <button
                  key={chapter.id}
                  type="button"
                  aria-label={`Mergi la learning path ${index + 1}`}
                  onClick={() => goTo(index)}
                  className={cn(
                    "flex h-16 w-24 items-center justify-center rounded-2xl border-2 bg-white p-3 transition-all sm:h-20 sm:w-28",
                    isSelected ? undefined : "border-[#e5e5e5] hover:border-[#cfcfcf]"
                  )}
                  style={
                    isSelected
                      ? {
                          borderColor: colors.accent,
                          boxShadow: `0 0 0 2px ${colors.accentRing}, 0 4px 10px rgba(0,0,0,0.05)`,
                        }
                      : undefined
                  }
                >
                  {chapter.icon_url ? (
                    <img
                      src={chapter.icon_url}
                      alt={chapter.title}
                      className="h-full w-full object-contain"
                      loading="lazy"
                      draggable={false}
                    />
                  ) : (
                    <BookOpen className="h-7 w-7" style={{ color: colors.accent }} />
                  )}
                </button>
              )
            })}
          </div>

          <button
            type="button"
            aria-label="Next learning path"
            onClick={goNext}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#e0e0e0] bg-white text-[#666] transition-colors hover:border-[#bbb] hover:text-[#333]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  )
}
