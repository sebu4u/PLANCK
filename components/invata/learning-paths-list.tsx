"use client"

import {
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from "react"
import Link from "next/link"
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { useRouter, useSearchParams } from "next/navigation"
import { motion, useReducedMotion } from "framer-motion"
import { BookOpen, ChevronDown, KeyRound, Loader2, LockKeyhole, LockKeyholeOpen, Trash2 } from "lucide-react"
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
  startsLockedSection: boolean
  unlock: UnlockControls
  completedLessonIds: string[]
  lessonProgressByLessonId: LessonProgressByLessonId
  shouldEnhanceDesktopScroller: boolean
  isDeletingPersonalizedChapter?: boolean
  onDeletePersonalizedChapter?: (chapter: LearningPathHubChapter) => void
}

type UnlockControls = {
  pendingId: string | null
  openedId: string | null
  notice: { chapterId: string; message: string } | null
  disabled: boolean
  costsKey: boolean
  request: (chapterId: string) => void
}

function MobilePathDetails({
  chapter, lessons, unlock,
}: {
  chapter: LearningPathHubChapter
  lessons: LearningPathHubLesson[]
  unlock?: UnlockControls
}) {
  const [open, setOpen] = useState(false)
  const pending = unlock?.pendingId === chapter.id
  const opened = unlock?.openedId === chapter.id
  const notice = unlock?.notice?.chapterId === chapter.id ? unlock.notice.message : null

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label={`Detalii despre traseul ${chapter.title}`}
          className="absolute inset-0 z-[291] rounded-xl focus-visible:ring-2 focus-visible:ring-violet-500 sm:hidden"
        />
      </SheetTrigger>
      <SheetContent
        side="bottom"
        overlayClassName="z-[350] bg-black/35 backdrop-blur-sm"
        className="z-[351] flex max-h-[85dvh] flex-col gap-0 rounded-t-3xl border-0 bg-white p-0 text-zinc-900 data-[state=open]:duration-300 motion-reduce:animate-none"
      >
        <div className="mx-auto my-3 h-1 w-10 shrink-0 rounded-full bg-zinc-200" />
        <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pb-6">
          <div className="flex items-center gap-4 pr-6">
            {chapter.icon_url ? (
              <img src={chapter.icon_url} alt="" className="size-16 shrink-0 object-contain" />
            ) : <BookOpen className="size-10 shrink-0 text-violet-600" />}
            <div>
              <SheetTitle className="text-xl font-bold leading-tight text-zinc-900">{chapter.title}</SheetTitle>
              <p className="mt-1 text-sm font-semibold text-violet-700">
                {lessons.length === 1 ? "1 lecție" : `${lessons.length} lecții`}
                {unlock?.costsKey && !opened && lessons.length > 0 ? " · 1 cheie" : ""}
              </p>
            </div>
          </div>
          <SheetDescription className="mt-4 text-sm leading-6 text-zinc-600">
            {chapter.description || (lessons.length ? "Descoperă lecțiile acestui traseu." : "Lecțiile vor fi disponibile în curând.")}
          </SheetDescription>
          <LearningPathDisplayTags tags={chapter.tags} />
          {lessons.length > 0 && <h3 className="mt-5 font-bold">Ce vei învăța</h3>}
          <ol className="divide-y divide-zinc-100">
            {open && lessons.map((lesson, index) => {
              const row = (
                <>
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-violet-50 text-xs font-bold text-violet-700">{index + 1}</span>
                  <span className="flex-1">{lesson.title}</span>
                  {unlock && <LockKeyhole className="size-4 text-zinc-400" aria-hidden />}
                </>
              )
              const rowClass = "flex items-center gap-3 py-3 text-sm font-medium"
              return (
                <li key={lesson.id}>
                  {unlock ? <div className={rowClass}>{row}</div> : (
                    <Link href={getLearningPathLessonHref(chapter, lesson)} prefetch={false} className={rowClass}>{row}</Link>
                  )}
                </li>
              )
            })}
          </ol>
        </div>
        {unlock && lessons.length > 0 && (
          <div className="shrink-0 border-t border-zinc-100 px-5 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            {notice && <p role="status" className="mb-3 text-center text-sm text-violet-900">{notice}</p>}
            <button type="button" disabled={unlock.disabled} onClick={() => unlock.request(chapter.id)}
              className={cn("flex min-h-12 w-full items-center justify-center gap-2 rounded-xl font-bold text-white transition-colors",
                opened ? "bg-emerald-600" : "bg-violet-600 shadow-[0_3px_0_#5b21b6]")}>
              {pending ? <Loader2 className="size-5 animate-spin" /> : opened ? <LockKeyholeOpen className="size-5" /> : <KeyRound className="size-5" />}
              {opened ? "Deblocat!" : "Deblochează traseul"}
            </button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}

function MobileLockedLessonMap({
  chapter, lessons,
}: {
  chapter: LearningPathHubChapter
  lessons: LearningPathHubLesson[]
}) {
  const preview = lessons.slice(0, 4)
  if (!preview.length) {
    return <p className="pb-16 text-center text-sm text-zinc-600 sm:hidden">Lecțiile vor fi disponibile în curând.</p>
  }

  return (
    <ol
      aria-label="Primele lecții din traseu"
      className={cn("pointer-events-none mx-auto max-w-sm sm:hidden", preview.length === 1 ? "pb-16" : "pb-6")}
    >
      {preview.map((entry, index) => {
        const lesson = withLessonIllustration(chapter, entry)
        const right = index % 2 === 1
        return (
          <li key={lesson.id}>
            {index > 0 && (
              <svg
                aria-hidden="true"
                viewBox="0 0 100 24"
                preserveAspectRatio="none"
                className={cn("mx-auto h-6 w-1/3 text-violet-300", !right && "-scale-x-100")}
              >
                <path d="M 2 0 C 2 20 98 4 98 24" fill="none" stroke="currentColor"
                  strokeWidth="3" strokeLinecap="round" strokeDasharray="4 6" vectorEffect="non-scaling-stroke" />
              </svg>
            )}
            <div className={cn(
              "flex min-h-16 items-center gap-2.5 rounded-2xl border border-violet-100 bg-white p-2.5 shadow-[0_3px_0_#e8e3f7]",
              preview.length > 1 && (right ? "ml-[14%]" : "mr-[14%]"),
            )}>
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 font-bold text-violet-600">
                {lesson.image_url ? (
                  <img src={lesson.image_url} loading="lazy" alt="" className="size-full object-contain p-1 mix-blend-multiply" />
                ) : index + 1}
              </span>
              <span className="line-clamp-2 min-w-0 break-words text-sm font-semibold leading-snug text-zinc-800">
                {lesson.title}
              </span>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

function LockedPathPreview({
  chapter, lessons, unlock,
}: {
  chapter: LearningPathHubChapter
  lessons: LearningPathHubLesson[]
  unlock: UnlockControls
}) {
  const reducedMotion = useReducedMotion()
  const opened = unlock.openedId === chapter.id
  const pending = unlock.pendingId === chapter.id
  const countLabel = lessons.length === 1 ? "1 lecție" : `${lessons.length} lecții`
  const notice = unlock.notice?.chapterId === chapter.id ? unlock.notice.message : null

  return (
    <div className={cn(
      "relative isolate transition-colors duration-300 sm:rounded-3xl sm:border sm:p-6",
      opened ? "sm:border-emerald-200 sm:bg-emerald-50" : "sm:border-violet-100 sm:bg-gradient-to-br sm:from-white sm:to-violet-50",
    )}>
      <MobilePathDetails chapter={chapter} lessons={lessons} unlock={unlock} />
      <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:gap-6 sm:text-left">
        <motion.div
          className="flex size-24 shrink-0 items-center justify-center"
          animate={opened && !reducedMotion ? { scale: [1, 1.15, 1], rotate: [0, -6, 0] } : {}}
          transition={{ duration: 0.35 }}
        >
          {chapter.icon_url ? (
            <img src={chapter.icon_url} alt="" loading="lazy" className="size-full object-contain mix-blend-multiply" />
          ) : <BookOpen className="size-10 text-violet-500" aria-hidden />}
        </motion.div>
        <div className="min-w-0 flex-1">
          <p className="mb-1 hidden text-xs font-semibold text-violet-700 sm:block">
            {countLabel}
            {unlock.costsKey && lessons.length > 0 && !opened ? " · 1 cheie" : ""}
          </p>
          <h2 className="text-lg font-bold leading-tight text-[#111] sm:text-xl">{chapter.title}</h2>
          <div className="hidden sm:block"><LearningPathDisplayTags tags={chapter.tags} /></div>
        </div>
      </div>
      {chapter.description && (
        <p className="mt-2 line-clamp-3 text-center text-sm leading-5 text-zinc-600 sm:mt-4 sm:text-left sm:leading-6">
          {chapter.description}
        </p>
      )}
      <p className="mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold text-violet-700 sm:hidden">
        <BookOpen className="size-4" aria-hidden />
        {countLabel}
      </p>
      <div className="relative mt-5 sm:mt-4 sm:flex sm:items-center sm:justify-between sm:gap-4 sm:border-t sm:border-violet-100 sm:pt-4">
        <MobileLockedLessonMap chapter={chapter} lessons={lessons} />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-3 -bottom-3 h-36 bg-white/55 backdrop-blur-lg [mask-image:linear-gradient(to_bottom,transparent,black_60%)] sm:hidden"
        />
        <p className="hidden text-sm leading-6 text-zinc-600 sm:line-clamp-2">
          {lessons.length ? lessons.slice(0, 3).map((lesson) => lesson.title).join(" · ") : "Lecțiile vor fi disponibile în curând."}
          {lessons.length > 3 && " …"}
        </p>
        <motion.button
          type="button"
          disabled={unlock.disabled || !lessons.length}
          onClick={() => unlock.request(chapter.id)}
          whileTap={reducedMotion ? undefined : { scale: 0.96 }}
          className={cn(
            "absolute inset-x-0 bottom-0 z-[292] mx-auto inline-flex min-h-12 w-full max-w-xs shrink-0 items-center justify-center gap-2 rounded-xl px-2 text-sm font-bold text-white transition-colors focus-visible:outline-offset-4 disabled:cursor-default sm:static sm:mx-0 sm:min-h-11 sm:w-auto sm:px-5",
            opened ? "bg-emerald-600" : "bg-violet-600 shadow-[0_3px_0_#5b21b6] enabled:hover:bg-violet-700",
            !pending && !opened && (unlock.disabled || !lessons.length) && "opacity-60",
          )}
        >
          {opened ? <LockKeyholeOpen className="size-4" aria-hidden /> : pending ? (
            <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />
          ) : (
            <>
              <KeyRound className="size-5 sm:hidden" aria-hidden />
              <LockKeyhole className="hidden size-4 sm:block" aria-hidden />
            </>
          )}
          <span aria-live="polite">
            {opened ? "Deblocat!" : (
              <>
                <span className="sm:hidden">Deblochează traseul</span>
                <span className="hidden sm:inline">Deblochează</span>
              </>
            )}
          </span>
        </motion.button>
      </div>
      {notice && <p role="status" className="mt-3 text-sm text-violet-900">{notice}</p>}
    </div>
  )
}

function InvataChapterSection({
  chapter,
  chapterIndex,
  chapterLessons: lessons,
  isLocked,
  startsLockedSection,
  unlock,
  completedLessonIds,
  lessonProgressByLessonId,
  shouldEnhanceDesktopScroller,
  isDeletingPersonalizedChapter = false,
  onDeletePersonalizedChapter,
}: InvataChapterSectionProps) {
  const sectionRef = useRegisterInvataChapterSection(chapterIndex)
  const imagesEnabled = useInvataChapterImagesEnabled(chapterIndex)
  const chapterLessons = useMemo(
    () => isLocked ? lessons : lessons.map((lesson) => withLessonIllustration(chapter, lesson)),
    [chapter, isLocked, lessons]
  )
  const canDeletePersonalizedChapter = chapter.is_personalized === true && !!onDeletePersonalizedChapter

  if (isHiddenGeneratingChapter(chapter)) {
    return null
  }

  if (isLocked) {
    return (
      <section
        ref={sectionRef}
        id={invataChapterSectionDomId(chapter.id)}
        data-invata-chapter-section={chapter.id}
        aria-label={chapter.title}
        className="scroll-mt-4"
      >
        {startsLockedSection && (
          <h2 className="mb-7 flex items-center gap-3 text-lg font-bold text-zinc-900 sm:hidden">
            <span className="h-px flex-1 bg-zinc-200" aria-hidden />
            Trasee blocate
            <span className="h-px flex-1 bg-zinc-200" aria-hidden />
          </h2>
        )}
        <LockedPathPreview chapter={chapter} lessons={lessons} unlock={unlock} />
      </section>
    )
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
        <MobilePathDetails chapter={chapter} lessons={lessons} />
        <div className="flex items-start justify-between gap-3">
          <div className="relative min-w-0 flex-1">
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
                className="relative z-[292] mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#e6e6e6] bg-white px-3 py-1.5 text-xs font-semibold text-[#5f5f5f] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-60"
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
  unlock,
}: {
  chapters: LearningPathHubChapter[]
  lessonsByChapter: Record<string, LearningPathHubLesson[]>
  completedLessonIds: string[]
  lockedChapterIds: Set<string>
  unlock: UnlockControls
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
                if (lockedChapterIds.has(chapter.id)) {
                  return (
                    <div key={chapter.id} className="w-[min(72vw,32rem)] shrink-0">
                      <LockedPathPreview chapter={chapter} lessons={chapterLessons} unlock={unlock} />
                    </div>
                  )
                }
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
  const [unlockNotice, setUnlockNotice] = useState<UnlockControls["notice"]>(null)
  const [opened, setOpened] = useState<{ id: string; href: string } | null>(null)
  const router = useRouter()
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    if (!opened) return
    const timer = window.setTimeout(() => {
      // Commit the reordered catalog with navigation, so the card stays in place during the animation.
      startTransition(() => {
        setHubLockedChapterIds((ids) => ids.filter((id) => id !== opened.id))
        setHubUnlockedChapterIds((ids) => ids.includes(opened.id) ? ids : [...ids, opened.id])
        setOpened(null)
        router.push(opened.href)
      })
    }, reducedMotion ? 0 : 420)
    return () => window.clearTimeout(timer)
  }, [opened, reducedMotion, router])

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
      pinnedChapterId: pinnedChapterId && !hubLockedChapterIds.includes(pinnedChapterId) ? pinnedChapterId : null,
    }),
    [hubLockedChapterIds, hubUnlockedChapterIds, pinnedChapterId],
  )
  const hubUnlockedChapterIdSet = useMemo(
    () => new Set(hubUnlockedChapterIds),
    [hubUnlockedChapterIds],
  )

  const requestUnlock = useCallback(
    async (chapterId: string) => {
      if (authLoading || unlockPendingId || opened) return
      const chapter = [...hubChapters, ...hubArchivedChapters].find((entry) => entry.id === chapterId)
      const firstLesson = hubLessonsByChapter[chapterId]?.[0]
      if (!chapter || !firstLesson) return
      if (!user) {
        router.push("/register")
        return
      }
      if (!unlimitedKeys && (spareKeys ?? 0) <= 0) {
        setUnlockNotice({ chapterId, message: "Finalizează un traseu ca să primești o cheie." })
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
          unlocked?: boolean
          spareKeys?: number | null
          unlimitedKeys?: boolean
        }
        if (!response.ok || !data.unlocked) {
          setUnlockNotice({
            chapterId,
            message: data.error || "Nu am putut debloca traseul.",
          })
          return
        }
        if ("spareKeys" in data) setSpareKeys(data.spareKeys ?? null)
        if (typeof data.unlimitedKeys === "boolean") setUnlimitedKeys(data.unlimitedKeys)
        markLearningPathUnlocksChanged()
        setOpened({ id: chapterId, href: getLearningPathLessonHref(chapter, firstLesson) })
      } catch {
        setUnlockNotice({ chapterId, message: "Conexiunea a eșuat. Încearcă din nou." })
      } finally {
        setUnlockPendingId(null)
      }
    },
    [authLoading, hubArchivedChapters, hubChapters, hubLessonsByChapter, opened, router, spareKeys, unlimitedKeys, unlockPendingId, user],
  )

  const unlock: UnlockControls = {
    pendingId: unlockPendingId,
    openedId: opened?.id ?? null,
    notice: unlockNotice,
    disabled: authLoading || !!unlockPendingId || !!opened,
    costsKey: !unlimitedKeys,
    request: requestUnlock,
  }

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

  const firstLockedIndex = visibleChapters.findIndex((chapter) => lockedChapterIdSet.has(chapter.id))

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

      <div className="space-y-16 sm:space-y-10">
        {visibleChapters.map((chapter, chapterIndex) => (
          <InvataChapterSection
            key={chapter.id}
            chapter={chapter}
            chapterIndex={chapterIndex}
            chapterLessons={hubLessonsByChapter[chapter.id] || []}
            isLocked={lockedChapterIdSet.has(chapter.id)}
            startsLockedSection={chapterIndex === firstLockedIndex}
            unlock={unlock}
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
        unlock={unlock}
      />
    </div>
  )
}
