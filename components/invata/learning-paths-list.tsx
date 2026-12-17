"use client"

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { motion } from "framer-motion"
import { BookOpen, ChevronDown, Loader2, Trash2 } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { getLearningPathLessonHref } from "@/lib/learning-path-routes"
import { withChapterIllustration, withLessonIllustration } from "@/lib/learning-path-images"
import { cn } from "@/lib/utils"
import type {
  LearningPathHubChapter,
  LearningPathHubLesson,
} from "@/lib/supabase-learning-paths"
import type { ElasticLessonsScrollerProps } from "@/components/invata/elastic-lessons-scroller"
import { GUEST_LEARNING_PATH_PROGRESS_COOKIE, readGuestLearningPathProgressFromDocument } from "@/lib/guest-learning-path-cookie"
import { dispatchInvataHubRefresh, INVATA_HUB_REFRESH_EVENT } from "@/lib/invata/hub-events"
import {
  chapterMatchesInvataSubjectFilter,
  type InvataSubjectFilter,
  type InvataSubjectId,
} from "@/lib/invata-config"
import { sortLearningPathChaptersForHub } from "@/lib/learning-path-hub-order"
import { markLearningPathUnlocksChanged } from "@/lib/learning-path-key-events"
import { getLearningPathDisplayTags } from "@/lib/learning-path-tags"
import { LessonHubSquareCardProgressBar } from "@/components/invata/lesson-item-progress-bar"
import { LearningPathSegmentedProgress } from "@/components/invata/learning-path-segmented-progress"
import { InvataMobileLessonList } from "@/components/invata/invata-mobile-lesson-card"
import {
  INVATA_HUB_CHAPTER_IMAGE_Z,
  INVATA_HUB_LESSON_CARDS_Z,
} from "@/components/invata/invata-hub-layout-constants"
import { invataChapterSectionDomId } from "@/lib/invata/chapter-section-dom"
import {
  InvataDeferredImage,
  useInvataChapterImagesEnabled,
  useRegisterInvataChapterSection,
} from "@/components/invata/invata-chapter-image-load-context"
import { useSetInvataHubChapters } from "@/components/invata/invata-hub-nav-context"

export type LessonProgressByLessonId = Record<string, { completed: number; total: number }>

interface LearningPathsListProps {
  chapters: LearningPathHubChapter[]
  archivedChapters?: LearningPathHubChapter[]
  lessonsByChapter: Record<string, LearningPathHubLesson[]>
  lockedChapterIds?: string[]
  unlockedChapterIds?: string[]
  spareKeys?: number | null
  unlimitedKeys?: boolean
  completedLessonIds?: string[]
  lessonProgressByLessonId?: LessonProgressByLessonId
  preferredSubject?: InvataSubjectId | null
  startedLastActivityByChapterId?: Record<string, number>
  subjectFilter?: InvataSubjectFilter
  /** Desktop hub only — mobile tree is still in the DOM and must not mount a second spy. */
  showChapterIndicator?: boolean
}

type HubProgressResponse = {
  completedLessonIds?: string[]
  lessonProgressByLessonId?: LessonProgressByLessonId
  error?: string
}

type HubSessionResponse = {
  chapters?: LearningPathHubChapter[]
  archivedChapters?: LearningPathHubChapter[]
  lessonsByChapter?: Record<string, LearningPathHubLesson[]>
  lockedChapterIds?: string[]
  unlockedChapterIds?: string[]
  spareKeys?: number | null
  unlimitedKeys?: boolean
  lessonProgressByLessonId?: LessonProgressByLessonId
  preferredSubject?: InvataSubjectId | null
  startedLastActivityByChapterId?: Record<string, number>
  error?: string
}

function hasGuestLearningPathProgressCookie() {
  if (typeof document === "undefined") return false
  return document.cookie
    .split(";")
    .some((part) => part.trim().startsWith(`${GUEST_LEARNING_PATH_PROGRESS_COOKIE}=`))
}

function useShouldLoadMediaQuery(mediaQueryText: string) {
  const [shouldLoad, setShouldLoad] = useState(false)

  useEffect(() => {
    if (shouldLoad || typeof window === "undefined") return

    const mediaQuery = window.matchMedia(mediaQueryText)
    if (mediaQuery.matches) {
      setShouldLoad(true)
      return
    }

    const handleChange = (event: MediaQueryListEvent) => {
      if (event.matches) setShouldLoad(true)
    }

    mediaQuery.addEventListener("change", handleChange)
    return () => mediaQuery.removeEventListener("change", handleChange)
  }, [mediaQueryText, shouldLoad])

  return shouldLoad
}

function useShouldEnhanceDesktopScroller() {
  return useShouldLoadMediaQuery("(min-width: 640px)")
}

function useShouldLoadDesktopChapterIndicator() {
  return useShouldLoadMediaQuery("(min-width: 1024px)")
}

type ElasticScrollerComponent = ComponentType<ElasticLessonsScrollerProps>
type ChapterSectionIndicatorComponent = ComponentType<{ chapterIds: string[] }>

function LazyInvataChapterSectionIndicator({
  chapterIds,
  enabled,
}: {
  chapterIds: string[]
  enabled: boolean
}) {
  const [Indicator, setIndicator] = useState<ChapterSectionIndicatorComponent | null>(null)

  useEffect(() => {
    if (!enabled || Indicator) return

    let cancelled = false
    void import("@/components/invata/invata-chapter-section-indicator").then((mod) => {
      if (!cancelled) {
        setIndicator(() => mod.InvataChapterSectionIndicator)
      }
    })

    return () => {
      cancelled = true
    }
  }, [enabled, Indicator])

  if (!Indicator) return null

  return <Indicator chapterIds={chapterIds} />
}

interface LazyElasticLessonsScrollerProps extends ElasticLessonsScrollerProps {
  enabled: boolean
}

function LazyElasticLessonsScroller({
  children,
  bleedMargins = true,
  enabled,
}: LazyElasticLessonsScrollerProps) {
  const [Scroller, setScroller] = useState<ElasticScrollerComponent | null>(null)

  useEffect(() => {
    if (!enabled || Scroller) return

    let cancelled = false
    void import("@/components/invata/elastic-lessons-scroller").then((mod) => {
      if (!cancelled) {
        setScroller(() => mod.ElasticLessonsScroller)
      }
    })

    return () => {
      cancelled = true
    }
  }, [enabled, Scroller])

  if (Scroller) {
    return <Scroller bleedMargins={bleedMargins}>{children}</Scroller>
  }

  return (
    <div className="relative">
      <div
        className={
          bleedMargins
            ? "-mx-5 overflow-x-auto scrollbar-hide px-5 pb-2 sm:mx-0 sm:px-0 sm:pb-0"
            : "overflow-x-auto scrollbar-hide px-5 pb-2 sm:pb-0"
        }
      >
        <div
          className={`flex min-w-max items-start gap-4 sm:gap-5 ${
            bleedMargins ? "pr-5 sm:pr-0" : "pr-5"
          }`}
        >
          {children}
        </div>
      </div>
    </div>
  )
}

function isHiddenGeneratingChapter(chapter: LearningPathHubChapter): boolean {
  return chapter.generation_status === "creating" || chapter.generation_status === "failed"
}

function chapterProgressCompletedCount(
  lessons: LearningPathHubLesson[],
  completedLessonIds: string[],
  lessonProgressByLessonId: LessonProgressByLessonId,
  guestCompletedItemIdsByLessonId: Record<string, string[]>,
): number {
  const completedLessonIdSet = new Set(completedLessonIds)
  let completed = 0
  for (const lesson of lessons) {
    if (completedLessonIdSet.has(lesson.id)) completed += 1
    const progress = lessonProgressByLessonId[lesson.id]
    if (progress && progress.completed > 0) completed += progress.completed
    completed += guestCompletedItemIdsByLessonId[lesson.id]?.length ?? 0
  }
  return completed
}

function LearningPathDisplayTags({ tags }: { tags: unknown }) {
  const displayTags = getLearningPathDisplayTags(tags)
  if (!displayTags.length) return null

  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {displayTags.map((tag) => (
        <span
          key={tag}
          className="rounded-full border border-[#e6e6e6] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#6f6f6f]"
        >
          {tag}
        </span>
      ))}
    </div>
  )
}

interface InvataChapterSectionProps {
  chapter: LearningPathHubChapter
  chapterIndex: number
  chapterLessons: LearningPathHubLesson[]
  isLocked: boolean
  unlockPending: boolean
  unlockNotice: { message: string; href?: string; hrefLabel?: string } | null
  onUnlock: (chapterId: string) => void
  completedLessonIds: string[]
  lessonProgressByLessonId: LessonProgressByLessonId
  shouldEnhanceDesktopScroller: boolean
  isDeletingPersonalizedChapter?: boolean
  onDeletePersonalizedChapter?: (chapter: LearningPathHubChapter) => void
}

function PathLockButton({
  chapterId,
  pending,
  notice,
  onUnlock,
}: {
  chapterId: string
  pending: boolean
  notice: { message: string; href?: string; hrefLabel?: string } | null
  onUnlock: (chapterId: string) => void
}) {
  return (
    <div className="relative shrink-0">
      <motion.button
        type="button"
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          onUnlock(chapterId)
        }}
        disabled={pending}
        aria-label="Deblochează traseul"
        animate={pending ? { rotate: -18, scale: 1.08 } : { rotate: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 420, damping: 22 }}
        className="inline-flex h-12 w-12 items-center justify-center disabled:opacity-70"
      >
        <img src="/lock.png" alt="" className="h-12 w-12 scale-125 object-contain" draggable={false} />
      </motion.button>
      {notice ? (
        <div
          className="absolute right-0 top-12 z-30 w-64 rounded-2xl border border-[#ece6f5] bg-white p-3 text-left shadow-[0_16px_40px_rgba(17,17,17,0.12)]"
          onClick={(event) => event.stopPropagation()}
        >
          <p className="text-sm leading-snug text-[#3f3a4a]">{notice.message}</p>
          {notice.href ? (
            <Link href={notice.href} className="mt-2 inline-flex text-sm font-semibold text-[#7c3aed]">
              {notice.hrefLabel ?? "Continuă"}
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function InvataChapterSection({
  chapter,
  chapterIndex,
  chapterLessons: lessons,
  isLocked,
  unlockPending,
  unlockNotice,
  onUnlock,
  completedLessonIds,
  lessonProgressByLessonId,
  shouldEnhanceDesktopScroller,
  isDeletingPersonalizedChapter = false,
  onDeletePersonalizedChapter,
}: InvataChapterSectionProps) {
  const sectionRef = useRegisterInvataChapterSection(chapterIndex)
  const imagesEnabled = useInvataChapterImagesEnabled(chapterIndex)
  const chapterLessons = useMemo(
    () => lessons.map((lesson) => withLessonIllustration(chapter, lesson)),
    [chapter, lessons]
  )
  const canDeletePersonalizedChapter = chapter.is_personalized === true && !!onDeletePersonalizedChapter

  if (isHiddenGeneratingChapter(chapter)) {
    return null
  }

  return (
    <section
      ref={sectionRef}
      id={invataChapterSectionDomId(chapter.id)}
      data-invata-chapter-section={chapter.id}
      className={
        chapterIndex === 0
          ? "relative max-sm:scroll-mt-4 sm:scroll-mt-0"
          : "relative max-sm:scroll-mt-4 border-t border-[#ececec] pt-10 sm:scroll-mt-0 sm:pt-10"
      }
      aria-label={chapter.title}
    >
      <div className="relative mb-5 sm:hidden">
        <div className="flex items-start justify-between gap-3">
          <div
            className="relative min-w-0 flex-1"
            style={{ zIndex: INVATA_HUB_LESSON_CARDS_Z }}
          >
            <h2 className="text-xl font-bold text-[#111111]">{chapter.title}</h2>
            {chapter.description ? (
              <p className="mt-1 text-sm text-[#707070]">{chapter.description}</p>
            ) : null}
            <LearningPathDisplayTags tags={chapter.tags} />
            {canDeletePersonalizedChapter ? (
              <button
                type="button"
                onClick={() => onDeletePersonalizedChapter?.(chapter)}
                disabled={isDeletingPersonalizedChapter}
                className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#e6e6e6] bg-white px-3 py-1.5 text-xs font-semibold text-[#5f5f5f] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isDeletingPersonalizedChapter ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Șterge
              </button>
            ) : null}
          </div>
          <div className="flex shrink-0 items-start gap-2">
            {chapter.icon_url ? (
              <div
                className="relative shrink-0"
                style={{ zIndex: INVATA_HUB_CHAPTER_IMAGE_Z }}
              >
                <InvataDeferredImage
                  src={chapter.icon_url}
                  enabled={imagesEnabled}
                  alt=""
                  className="h-20 w-20 object-contain"
                />
              </div>
            ) : (
              <div
                className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-[#f1f1f1] text-[#5f5f5f]"
                style={{ zIndex: INVATA_HUB_CHAPTER_IMAGE_Z }}
              >
                <BookOpen className="h-10 w-10" aria-hidden="true" />
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mb-5 hidden sm:flex sm:items-center sm:justify-between sm:gap-5">
        <div className="flex min-w-0 flex-1 items-start gap-5 sm:items-center">
          {chapter.icon_url ? (
            <InvataDeferredImage
              src={chapter.icon_url}
              enabled={imagesEnabled}
              alt={chapter.title}
              className={cn(
                "h-24 w-24 shrink-0 rounded-xl object-contain sm:h-28 sm:w-28"
              )}
            />
          ) : (
            <div
              className={cn(
                "flex h-24 w-24 shrink-0 items-center justify-center rounded-xl bg-[#f1f1f1] text-[#5f5f5f] sm:h-28 sm:w-28"
              )}
            >
              <BookOpen className="h-12 w-12 sm:h-14 sm:w-14" />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-semibold text-[#111111]">{chapter.title}</h2>
              {chapter.is_personalized ? (
                <span className="rounded-full border border-[#e6e6e6] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#6f6f6f]">
                  Curs personalizat
                </span>
              ) : null}
            </div>
            {chapter.description ? (
              <p className="mt-0.5 text-sm text-[#707070]">{chapter.description}</p>
            ) : null}
            <LearningPathDisplayTags tags={chapter.tags} />
            {chapterLessons.length > 0 ? (
              <LearningPathSegmentedProgress
                lessons={chapterLessons}
                completedLessonIds={completedLessonIds}
              />
            ) : null}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {canDeletePersonalizedChapter ? (
            <button
              type="button"
              onClick={() => onDeletePersonalizedChapter?.(chapter)}
              disabled={isDeletingPersonalizedChapter}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#e6e6e6] bg-white px-3 py-1.5 text-xs font-semibold text-[#5f5f5f] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isDeletingPersonalizedChapter ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Șterge
            </button>
          ) : null}
          {isLocked ? (
            <PathLockButton
              chapterId={chapter.id}
              pending={unlockPending}
              notice={unlockNotice}
              onUnlock={onUnlock}
            />
          ) : null}
        </div>
      </div>

      <div className="relative sm:hidden" style={{ zIndex: INVATA_HUB_LESSON_CARDS_Z }}>
        <InvataMobileLessonList
          chapter={chapter}
          lessons={chapterLessons}
          lessonProgressByLessonId={lessonProgressByLessonId}
          loadImages={imagesEnabled}
          isLocked={false}
        />
      </div>

      <div className="hidden sm:block">
        <div className="-mx-5 rounded-none bg-[#f7f7f7] p-5 sm:mx-0 sm:rounded-2xl sm:px-6 sm:pb-6 sm:pt-8">
          {chapterLessons.length ? (
            <LazyElasticLessonsScroller enabled={shouldEnhanceDesktopScroller}>
              {chapterLessons.map((lesson, lessonIndex) => {
                const lessonHref = getLearningPathLessonHref(chapter, lesson)
                const lessonProgress = lessonProgressByLessonId[lesson.id] ?? {
                  completed: 0,
                  total: 0,
                }
                const isLessonStarted =
                  lessonProgress.completed > 0 || completedLessonIds.includes(lesson.id)
                const cardContent = (
                  <div className="relative flex w-[168px] shrink-0 cursor-pointer flex-col items-center sm:w-[190px]">
                    <div className="relative flex h-[142px] w-[142px] items-center justify-center overflow-hidden rounded-2xl border-[3px] border-[#e6e6e6] border-b-[7px] bg-white p-3 transition-[transform,border-color,border-bottom-width] duration-200 hover:translate-y-1 hover:border-[#cfcfcf] hover:border-b-[4px] sm:h-[162px] sm:w-[162px]">
                      {isLessonStarted ? (
                        <LessonHubSquareCardProgressBar
                          completed={lessonProgress.completed}
                          total={lessonProgress.total}
                          accentColor={chapter.accent_color}
                        />
                      ) : null}
                      {lesson.image_url ? (
                        <InvataDeferredImage
                          src={lesson.image_url}
                          enabled={imagesEnabled}
                          alt={lesson.title}
                          className="h-full w-full object-contain"
                          draggable={false}
                          onDragStart={(event) => event.preventDefault()}
                        />
                      ) : (
                        <div className="h-full w-full rounded-xl bg-[#f3f3f3]" />
                      )}
                    </div>

                    {lessonIndex < chapterLessons.length - 1 ? (
                      <div className="pointer-events-none absolute left-[155px] top-[71px] h-[5px] w-[42px] bg-[#e6e6e6] sm:left-[176px] sm:top-[81px] sm:w-[48px]" />
                    ) : null}

                    <p className="mt-3 line-clamp-2 text-center text-base font-medium text-[#1f1f1f]">
                      {lesson.title}
                    </p>
                  </div>
                )

                return (
                  <Link
                    key={lesson.id}
                    href={lessonHref}
                    draggable={false}
                    onDragStart={(event) => event.preventDefault()}
                    className="block shrink-0"
                  >
                    {cardContent}
                  </Link>
                )
              })}
            </LazyElasticLessonsScroller>
          ) : (
            <p className="text-sm text-[#7a7a7a]">Acest capitol nu are încă lecții.</p>
          )}
        </div>
      </div>
    </section>
  )
}

function getArchivedChapterProgress(
  chapterLessons: LearningPathHubLesson[],
  completedLessonIds: string[],
): number {
  if (!chapterLessons.length) return 0
  const completed = new Set(completedLessonIds)
  const doneCount = chapterLessons.filter((lesson) => completed.has(lesson.id)).length
  return doneCount / chapterLessons.length
}

function InvataArchivedLearningPathsSection({
  chapters,
  lessonsByChapter,
  completedLessonIds,
  lockedChapterIds,
  unlockPendingId,
  unlockNotice,
  onUnlock,
}: {
  chapters: LearningPathHubChapter[]
  lessonsByChapter: Record<string, LearningPathHubLesson[]>
  completedLessonIds: string[]
  lockedChapterIds: Set<string>
  unlockPendingId: string | null
  unlockNotice: { chapterId: string; message: string; href?: string; hrefLabel?: string } | null
  onUnlock: (chapterId: string) => void
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [isMounted, setIsMounted] = useState(false)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setIsMounted(true)
      const frame = requestAnimationFrame(() => setIsVisible(true))
      return () => cancelAnimationFrame(frame)
    }

    setIsVisible(false)
    const timeout = window.setTimeout(() => setIsMounted(false), 300)
    return () => window.clearTimeout(timeout)
  }, [isOpen])

  if (!chapters.length) return null

  return (
    <section className="pt-8 sm:pt-10" aria-label="Arhivă trasee de învățare">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        className="flex w-full items-center gap-3 text-left"
      >
        <span className="shrink-0 text-base font-semibold text-[#6d6d6d] sm:text-lg">Arhivă</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#8a8a8a] transition-transform duration-200 sm:h-5 sm:w-5 ${
            isOpen ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
        <div className="h-px flex-1 bg-[#e4e4e4]" aria-hidden="true" />
      </button>

      {isMounted ? (
        <div
          className={`mt-5 rounded-2xl bg-[#f3f3f3] p-5 transition-all duration-300 ease-out sm:mt-6 sm:p-6 ${
            isVisible ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0"
          }`}
        >
          <div className="-mx-1 overflow-x-auto px-1 scrollbar-hide">
            <div className="flex min-w-max items-start gap-6 pb-1 sm:gap-8">
              {chapters.map((chapter, chapterIndex) => {
                const chapterLessons = lessonsByChapter[chapter.id] ?? []
                const progress = getArchivedChapterProgress(chapterLessons, completedLessonIds)
                const firstLesson = chapterLessons[0]
                const href = firstLesson ? getLearningPathLessonHref(chapter, firstLesson) : null

                const card = (
                  <>
                    <div className="relative">
                      {chapterIndex < chapters.length - 1 ? (
                        <div
                          className="pointer-events-none absolute left-[108px] top-[60px] z-0 h-[2px] w-[40px] bg-[#dddddd] sm:left-[118px] sm:top-[66px] sm:w-[44px]"
                          aria-hidden="true"
                        />
                      ) : null}

                      <div className="relative z-10 flex h-[120px] w-[120px] flex-col overflow-hidden rounded-2xl bg-white sm:h-[132px] sm:w-[132px]">
                        <div className="flex flex-1 items-center justify-center p-4 sm:p-5">
                          {chapter.icon_url ? (
                            <img
                              src={chapter.icon_url}
                              alt=""
                              className="h-full w-full object-contain grayscale"
                              loading="lazy"
                              draggable={false}
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center rounded-xl bg-[#f5f5f5] text-[#b0b0b0]">
                              <BookOpen className="h-10 w-10 sm:h-11 sm:w-11" aria-hidden="true" />
                            </div>
                          )}
                        </div>

                        {progress > 0 ? (
                          <div className="h-[3px] w-full bg-[#e8e8e8]" aria-hidden="true">
                            <div
                              className="h-full bg-[#22c55e] transition-[width] duration-300"
                              style={{ width: `${Math.round(progress * 100)}%` }}
                            />
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <p className="mt-3 line-clamp-3 text-center text-sm font-medium leading-snug text-[#1f1f1f]">
                      {chapter.title}
                    </p>
                    {lockedChapterIds.has(chapter.id) ? (
                      <div className="absolute right-0 top-0 z-20 hidden sm:block">
                        <PathLockButton
                          chapterId={chapter.id}
                          pending={unlockPendingId === chapter.id}
                          notice={unlockNotice?.chapterId === chapter.id ? unlockNotice : null}
                          onUnlock={onUnlock}
                        />
                      </div>
                    ) : null}
                  </>
                )

                return href ? (
                  <Link
                    key={chapter.id}
                    href={href}
                    className="relative flex w-[120px] shrink-0 flex-col items-center sm:w-[132px]"
                  >
                    {card}
                  </Link>
                ) : (
                  <div
                    key={chapter.id}
                    className="relative flex w-[120px] shrink-0 flex-col items-center sm:w-[132px]"
                  >
                    {card}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}

export function LearningPathsList({
  chapters,
  archivedChapters = [],
  lessonsByChapter,
  lockedChapterIds = [],
  unlockedChapterIds = [],
  spareKeys: spareKeysProp = 0,
  unlimitedKeys: unlimitedKeysProp = false,
  completedLessonIds = [],
  lessonProgressByLessonId = {},
  preferredSubject = null,
  startedLastActivityByChapterId = {},
  subjectFilter = "all",
  showChapterIndicator = false,
}: LearningPathsListProps) {
  const { loading: authLoading, user } = useAuth()
  const searchParams = useSearchParams()
  const setInvataHubChapters = useSetInvataHubChapters()
  const shouldEnhanceDesktopScroller = useShouldEnhanceDesktopScroller()
  const shouldLoadDesktopChapterIndicator = useShouldLoadDesktopChapterIndicator()
  const [deletingChapterId, setDeletingChapterId] = useState<string | null>(null)
  const [deletedChapterIds, setDeletedChapterIds] = useState<Set<string>>(() => new Set())
  const [hubChapters, setHubChapters] = useState(chapters)
  const [hubArchivedChapters, setHubArchivedChapters] = useState(archivedChapters)
  const [hubLessonsByChapter, setHubLessonsByChapter] = useState(lessonsByChapter)
  const [hubLockedChapterIds, setHubLockedChapterIds] = useState(lockedChapterIds)
  const [hubUnlockedChapterIds, setHubUnlockedChapterIds] = useState(unlockedChapterIds)
  const [spareKeys, setSpareKeys] = useState<number | null>(spareKeysProp)
  const [unlimitedKeys, setUnlimitedKeys] = useState(unlimitedKeysProp)
  const [unlockPendingId, setUnlockPendingId] = useState<string | null>(null)
  const [unlockNotice, setUnlockNotice] = useState<{
    chapterId: string
    message: string
    href?: string
    hrefLabel?: string
  } | null>(null)
  const [hubPreferredSubject, setHubPreferredSubject] = useState(preferredSubject)
  const [hubStartedLastActivityByChapterId, setHubStartedLastActivityByChapterId] = useState(
    startedLastActivityByChapterId,
  )
  const [hubSessionReadyUserId, setHubSessionReadyUserId] = useState<string | null>(null)
  const [hubRefreshToken, setHubRefreshToken] = useState(0)
  const lockedChapterIdSet = useMemo(
    () => new Set(hubLockedChapterIds),
    [hubLockedChapterIds],
  )
  const [hydratedCompletedLessonIds, setHydratedCompletedLessonIds] = useState(completedLessonIds)
  const [hydratedLessonProgressByLessonId, setHydratedLessonProgressByLessonId] =
    useState(lessonProgressByLessonId)

  useEffect(() => {
    const refresh = () => setHubRefreshToken((token) => token + 1)
    window.addEventListener(INVATA_HUB_REFRESH_EVENT, refresh)
    return () => window.removeEventListener(INVATA_HUB_REFRESH_EVENT, refresh)
  }, [])

  useEffect(() => {
    if (authLoading) return
    if (user) return

    setHubChapters(chapters)
    setHubArchivedChapters(archivedChapters)
    setHubLessonsByChapter(lessonsByChapter)
    setHubLockedChapterIds(lockedChapterIds)
    setHubUnlockedChapterIds(unlockedChapterIds)
    setSpareKeys(spareKeysProp)
    setUnlimitedKeys(unlimitedKeysProp)
    setHubPreferredSubject(preferredSubject)
    setHubStartedLastActivityByChapterId(startedLastActivityByChapterId)
    setHubSessionReadyUserId(null)
    setHydratedCompletedLessonIds(completedLessonIds)
    setHydratedLessonProgressByLessonId(lessonProgressByLessonId)
  }, [
    archivedChapters,
    authLoading,
    chapters,
    completedLessonIds,
    lessonProgressByLessonId,
    lessonsByChapter,
    lockedChapterIds,
    unlockedChapterIds,
    preferredSubject,
    spareKeysProp,
    unlimitedKeysProp,
    startedLastActivityByChapterId,
    user,
  ])

  useEffect(() => {
    if (authLoading || !user?.id) return

    const controller = new AbortController()
    setHubSessionReadyUserId(null)

    void (async () => {
      try {
        const response = await fetch("/api/invata/hub-session", {
          credentials: "same-origin",
          signal: controller.signal,
        })
        if (!response.ok) {
          setHubSessionReadyUserId(user.id)
          return
        }

        const data = (await response.json().catch(() => ({}))) as HubSessionResponse
        if (controller.signal.aborted) return

        if (Array.isArray(data.chapters)) setHubChapters(data.chapters)
        if (Array.isArray(data.archivedChapters)) setHubArchivedChapters(data.archivedChapters)
        if (data.lessonsByChapter && typeof data.lessonsByChapter === "object") {
          setHubLessonsByChapter(data.lessonsByChapter)
        }
        if (Array.isArray(data.lockedChapterIds)) setHubLockedChapterIds(data.lockedChapterIds)
        if (Array.isArray(data.unlockedChapterIds)) setHubUnlockedChapterIds(data.unlockedChapterIds)
        if ("spareKeys" in data) setSpareKeys(data.spareKeys ?? null)
        if (typeof data.unlimitedKeys === "boolean") setUnlimitedKeys(data.unlimitedKeys)
        if (data.preferredSubject !== undefined) setHubPreferredSubject(data.preferredSubject)
        if (data.startedLastActivityByChapterId && typeof data.startedLastActivityByChapterId === "object") {
          setHubStartedLastActivityByChapterId(data.startedLastActivityByChapterId)
        }
        if (data.lessonProgressByLessonId && typeof data.lessonProgressByLessonId === "object") {
          setHydratedLessonProgressByLessonId(data.lessonProgressByLessonId)
        }
        setHydratedCompletedLessonIds([])
        setHubSessionReadyUserId(user.id)
      } catch (error) {
        if ((error as Error)?.name === "AbortError") return
        setHubSessionReadyUserId(user.id)
      }
    })()

    return () => controller.abort()
  }, [authLoading, hubRefreshToken, user?.id])

  const guestProgressMap = useMemo(() => {
    if (authLoading || user) return {}
    return readGuestLearningPathProgressFromDocument()
  }, [authLoading, hubRefreshToken, user])

  const startedLastActivityForSort = useMemo(() => {
    const activity = { ...hubStartedLastActivityByChapterId }
    for (const chapter of [...hubChapters, ...hubArchivedChapters]) {
      if ((activity[chapter.id] ?? 0) > 0) continue
      const completed = chapterProgressCompletedCount(
        hubLessonsByChapter[chapter.id] ?? [],
        hydratedCompletedLessonIds,
        hydratedLessonProgressByLessonId,
        guestProgressMap,
      )
      if (completed > 0) activity[chapter.id] = completed
    }
    return activity
  }, [
    guestProgressMap,
    hubArchivedChapters,
    hubChapters,
    hubLessonsByChapter,
    hubStartedLastActivityByChapterId,
    hydratedCompletedLessonIds,
    hydratedLessonProgressByLessonId,
  ])

  const subjectForSort = subjectFilter === "all" ? hubPreferredSubject : subjectFilter
  const deblocatSlug = searchParams.get("deblocat")
  const pinnedChapterId = useMemo(() => {
    if (!deblocatSlug) return null
    const needle = deblocatSlug.toLowerCase()
    return (
      [...hubChapters, ...hubArchivedChapters].find(
        (chapter) => (chapter.slug ?? "").toLowerCase() === needle,
      )?.id ?? null
    )
  }, [deblocatSlug, hubArchivedChapters, hubChapters])
  const hubSortOptions = useMemo(
    () => ({
      lockedChapterIds: hubLockedChapterIds,
      unlockedChapterIds: hubUnlockedChapterIds,
      pinnedChapterId,
    }),
    [hubLockedChapterIds, hubUnlockedChapterIds, pinnedChapterId],
  )
  const hubUnlockedChapterIdSet = useMemo(
    () => new Set(hubUnlockedChapterIds),
    [hubUnlockedChapterIds],
  )

  const requestUnlock = useCallback(
    async (chapterId: string) => {
      if (unlockPendingId) return
      if (!user) {
        setUnlockNotice({
          chapterId,
          message: "Intră în cont ca să folosești o cheie.",
          href: "/register",
          hrefLabel: "Creează cont",
        })
        return
      }
      if (!unlimitedKeys && (spareKeys ?? 0) <= 0) {
        setUnlockNotice({
          chapterId,
          message: "Termină un traseu 100% ca să primești o cheie.",
          href: "/pricing",
          hrefLabel: "Vezi Premium",
        })
        return
      }

      setUnlockPendingId(chapterId)
      setUnlockNotice(null)
      try {
        const response = await fetch("/api/learning-path/unlock", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ chapterId }),
        })
        const data = (await response.json().catch(() => ({}))) as {
          error?: string
          spareKeys?: number | null
          unlimitedKeys?: boolean
        }
        if (!response.ok) {
          setUnlockNotice({
            chapterId,
            message: data.error || "Nu am putut debloca traseul.",
            href: response.status === 403 ? "/pricing" : undefined,
            hrefLabel: response.status === 403 ? "Vezi Premium" : undefined,
          })
          return
        }
        setHubLockedChapterIds((current) => current.filter((id) => id !== chapterId))
        setHubUnlockedChapterIds((current) => (current.includes(chapterId) ? current : [...current, chapterId]))
        markLearningPathUnlocksChanged()
        if ("spareKeys" in data) setSpareKeys(data.spareKeys ?? null)
        if (typeof data.unlimitedKeys === "boolean") setUnlimitedKeys(data.unlimitedKeys)
      } catch {
        setUnlockNotice({ chapterId, message: "Conexiunea a eșuat. Încearcă din nou." })
      } finally {
        setUnlockPendingId(null)
      }
    },
    [spareKeys, unlimitedKeys, unlockPendingId, user],
  )

  const visibleChapters = useMemo(() => {
    const filtered = hubChapters.filter(
      (chapter) =>
        !deletedChapterIds.has(chapter.id) &&
        !isHiddenGeneratingChapter(chapter) &&
        (chapterMatchesInvataSubjectFilter(chapter, subjectFilter) ||
          hubUnlockedChapterIdSet.has(chapter.id)),
    )
    return sortLearningPathChaptersForHub(filtered, subjectForSort, startedLastActivityForSort, hubSortOptions)
      .map(withChapterIllustration)
  }, [deletedChapterIds, hubChapters, hubSortOptions, hubUnlockedChapterIdSet, startedLastActivityForSort, subjectFilter, subjectForSort])
  const visibleArchivedChapters = useMemo(() => {
    const filtered =
      hubArchivedChapters.length === 0
        ? []
        : hubArchivedChapters.filter(
            (chapter) =>
              !deletedChapterIds.has(chapter.id) &&
              !isHiddenGeneratingChapter(chapter) &&
              (chapterMatchesInvataSubjectFilter(chapter, subjectFilter) ||
                hubUnlockedChapterIdSet.has(chapter.id)),
          )
    return sortLearningPathChaptersForHub(filtered, subjectForSort, startedLastActivityForSort, hubSortOptions)
      .map(withChapterIllustration)
  }, [deletedChapterIds, hubArchivedChapters, hubSortOptions, hubUnlockedChapterIdSet, startedLastActivityForSort, subjectFilter, subjectForSort])

  useEffect(() => {
    setInvataHubChapters?.(visibleChapters)
  }, [setInvataHubChapters, visibleChapters])

  useEffect(() => {
    setHydratedCompletedLessonIds(completedLessonIds)
  }, [completedLessonIds])

  useEffect(() => {
    setHydratedLessonProgressByLessonId(lessonProgressByLessonId)
  }, [lessonProgressByLessonId])

  const progressRequest = useMemo(() => {
    const allLessonIds: string[] = []
    const publicVisibleLessonIds: string[] = []
    const personalizedVisibleLessonIds: string[] = []

    for (const lessons of Object.values(hubLessonsByChapter)) {
      for (const lesson of lessons) {
        allLessonIds.push(lesson.id)
      }
    }

    for (const chapter of visibleChapters) {
      const target = chapter.is_personalized
        ? personalizedVisibleLessonIds
        : publicVisibleLessonIds
      for (const lesson of hubLessonsByChapter[chapter.id] ?? []) {
        target.push(lesson.id)
      }
    }

    return {
      allLessonIds,
      publicVisibleLessonIds,
      personalizedVisibleLessonIds,
    }
  }, [hubLessonsByChapter, visibleChapters])

  // The effect re-fires only when this signature actually changes. Reading the
  // request body through a ref keeps the dep array at a constant length and
  // primitive-friendly for React's diff.
  const progressRequestKey = useMemo(
    () =>
      `${progressRequest.allLessonIds.length}|${progressRequest.publicVisibleLessonIds.join(",")}|${progressRequest.personalizedVisibleLessonIds.join(",")}`,
    [progressRequest],
  )
  const progressRequestRef = useRef(progressRequest)
  useEffect(() => {
    progressRequestRef.current = progressRequest
  }, [progressRequest])

  useEffect(() => {
    if (authLoading) return
    if (user && hubSessionReadyUserId !== user.id) return
    if (!user && !hasGuestLearningPathProgressCookie()) return

    const request = progressRequestRef.current
    if (
      request.allLessonIds.length === 0 &&
      request.publicVisibleLessonIds.length === 0 &&
      request.personalizedVisibleLessonIds.length === 0
    ) {
      return
    }

    const controller = new AbortController()
    void (async () => {
      try {
        const response = await fetch("/api/invata/hub-progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(request),
          credentials: "same-origin",
          signal: controller.signal,
        })
        if (!response.ok) return
        const data = (await response.json().catch(() => ({}))) as HubProgressResponse
        if (controller.signal.aborted) return

        if (Array.isArray(data.completedLessonIds)) {
          setHydratedCompletedLessonIds(data.completedLessonIds)
        }
        if (data.lessonProgressByLessonId && typeof data.lessonProgressByLessonId === "object") {
          setHydratedLessonProgressByLessonId(data.lessonProgressByLessonId)
        }
      } catch (error) {
        if ((error as Error)?.name === "AbortError") return
      }
    })()

    return () => controller.abort()
  }, [authLoading, hubSessionReadyUserId, progressRequestKey, user])

  const handleDeletePersonalizedChapter = useCallback(
    async (chapter: LearningPathHubChapter) => {
      if (chapter.is_personalized !== true || deletingChapterId) return

      const confirmed = window.confirm(
        `Ștergi cursul personalizat „${chapter.title}”? Această acțiune nu poate fi anulată.`,
      )
      if (!confirmed) return

      setDeletingChapterId(chapter.id)
      try {
        const response = await fetch("/api/personalized-courses", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chapterId: chapter.id }),
          credentials: "same-origin",
        })
        const data = (await response.json().catch(() => ({}))) as { error?: string }

        if (!response.ok) {
          window.alert(data.error || "Nu am putut șterge cursul personalizat.")
          return
        }

        setDeletedChapterIds((current) => {
          const next = new Set(current)
          next.add(chapter.id)
          return next
        })
        dispatchInvataHubRefresh()
      } catch {
        window.alert("Conexiunea a eșuat. Încearcă din nou.")
      } finally {
        setDeletingChapterId(null)
      }
    },
    [deletingChapterId],
  )

  if (!visibleChapters.length && !visibleArchivedChapters.length) {
    return (
      <section className="rounded-2xl border border-[#e6e6e6] bg-[#f7f7f7] p-8 text-center">
        <h2 className="text-lg font-semibold text-[#1f1f1f]">
          {subjectFilter === "all"
            ? "Nu există încă learning paths."
            : "Niciun traseu pentru această materie."}
        </h2>
        <p className="mt-2 text-sm text-[#6f6f6f]">
          {subjectFilter === "all" ? (
            <>
              Adaugă capitole și lecții în tabelele dedicate pentru pagina{" "}
              <span className="font-medium">/invata</span>.
            </>
          ) : (
            "Schimbă filtrul din bara de tab-uri ca să vezi traseele altor materii."
          )}
        </p>
      </section>
    )
  }

  return (
    <div className="pb-14">
      <LazyInvataChapterSectionIndicator
        chapterIds={visibleChapters.map((c) => c.id)}
        enabled={showChapterIndicator && shouldLoadDesktopChapterIndicator}
      />

      <div className="space-y-12 sm:space-y-10">
        {visibleChapters.map((chapter, chapterIndex) => (
          <InvataChapterSection
            key={chapter.id}
            chapter={chapter}
            chapterIndex={chapterIndex}
            chapterLessons={hubLessonsByChapter[chapter.id] || []}
            isLocked={lockedChapterIdSet.has(chapter.id)}
            unlockPending={unlockPendingId === chapter.id}
            unlockNotice={unlockNotice?.chapterId === chapter.id ? unlockNotice : null}
            onUnlock={(chapterId) => void requestUnlock(chapterId)}
            completedLessonIds={hydratedCompletedLessonIds}
            lessonProgressByLessonId={hydratedLessonProgressByLessonId}
            shouldEnhanceDesktopScroller={shouldEnhanceDesktopScroller}
            isDeletingPersonalizedChapter={deletingChapterId === chapter.id}
            onDeletePersonalizedChapter={handleDeletePersonalizedChapter}
          />
        ))}
      </div>

      <InvataArchivedLearningPathsSection
        chapters={visibleArchivedChapters}
        lessonsByChapter={hubLessonsByChapter}
        completedLessonIds={hydratedCompletedLessonIds}
        lockedChapterIds={lockedChapterIdSet}
        unlockPendingId={unlockPendingId}
        unlockNotice={unlockNotice}
        onUnlock={(chapterId) => void requestUnlock(chapterId)}
      />
    </div>
  )
}
