import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { Navigation } from "@/components/navigation"
import { MarkLearningPathLessonProgress } from "@/components/invata/mark-learning-path-lesson-progress"
import { LearningPathLessonPage } from "@/components/invata/learning-path-lesson-page"
import { LearningPathLessonLockedPreview } from "@/components/invata/learning-path-lesson-locked-preview"
import { generateMetadata as generatePageMetadata, dynamicTitleSegment } from "@/lib/metadata"
import { getLearningPathAccessForUser } from "@/lib/learning-path-access"
import { withLessonIllustration } from "@/lib/learning-path-images"
import { createClient } from "@/lib/supabase/server"
import { resolveLearningPathLesson } from "@/lib/learning-path-lesson-context"
import {
  getCompletedLearningPathItemIdsForUser,
  getLearningPathChapterById,
  getLearningPathChapterBySlug,
  getLearningPathLessonById,
  getLearningPathLessonBySlug,
  getCanonicalLearningPathLessonPath,
  getLearningPathLessonItems,
  getLearningPathLessonsByChapterId,
  getNextIncompleteLearningPathItem,
  isUuid,
  learningPathUrlNeedsCanonicalRedirect,
} from "@/lib/supabase-learning-paths"
import { sanitizeTestContentJson } from "@/lib/learning-path-test"
export const dynamic = "force-dynamic"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ chapterSlug: string; lessonSlug: string }>
}): Promise<Metadata> {
  const { chapterSlug, lessonSlug } = await params
  const chapter = isUuid(chapterSlug)
    ? await getLearningPathChapterById(chapterSlug)
    : await getLearningPathChapterBySlug(chapterSlug)
  const lesson = isUuid(lessonSlug)
    ? await getLearningPathLessonById(lessonSlug)
    : await getLearningPathLessonBySlug(chapterSlug, lessonSlug)

  if (!chapter || !lesson || lesson.chapter_id !== chapter.id) {
    return generatePageMetadata("learning-paths")
  }

  const canonicalPath = getCanonicalLearningPathLessonPath(chapter, lesson)
  const description =
    lesson.description ||
    chapter.description ||
    `Lecție din traseul Planck Academy: ${chapter.title}. Pregătire pentru notă la clasă, BAC sau admitere.`

  return {
    title: dynamicTitleSegment(lesson.title),
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title: `${lesson.title} – Traseu Planck Academy`,
      description,
      url: `https://www.planck.academy${canonicalPath}`,
      type: "website",
    },
  }
}

export default async function InvataLessonDetailPage({
  params,
}: {
  params: Promise<{ chapterSlug: string; lessonSlug: string }>
}) {
  const { chapterSlug, lessonSlug } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { chapter, lesson, contentClient } = await resolveLearningPathLesson(supabase, user, chapterSlug, lessonSlug)
  if (!chapter || !lesson || lesson.chapter_id !== chapter.id) {
    notFound()
  }

  const displayLesson = withLessonIllustration(chapter, lesson)
  const access = await getLearningPathAccessForUser(supabase, user, chapter, lesson.id)
  if (access.dailyLimit === "blocked") redirect("/invata?tab=trasee&dailyLimit=1")
  if (access.mode === "browse") redirect("/invata?tab=trasee")
  const showRealContent = access.mode === "full"

  const canonicalRedirect = learningPathUrlNeedsCanonicalRedirect(chapterSlug, lessonSlug, chapter, lesson)
  if (canonicalRedirect) {
    redirect(canonicalRedirect)
  }

  const chapterLessons = showRealContent ? await getLearningPathLessonsByChapterId(chapter.id, contentClient) : []
  const currentLessonIndex = chapterLessons.findIndex((chapterLesson) => chapterLesson.id === lesson.id)
  const nextLesson =
    currentLessonIndex >= 0 && currentLessonIndex < chapterLessons.length - 1
      ? chapterLessons[currentLessonIndex + 1]
      : null

  const rawItems = showRealContent ? await getLearningPathLessonItems(lesson.id, contentClient) : []
  const items = rawItems.map((item) => ({
    ...item,
    content_json: sanitizeTestContentJson(item.item_type, item.content_json ?? null),
  }))
  let initialSelectedItemId: string | null = items[0]?.id ?? null
  let completedItemIdList: string[] = []

  if (items.length > 0 && user) {
    const completedItemIds = await getCompletedLearningPathItemIdsForUser(
      supabase,
      user.id,
      items.map((item) => item.id)
    )
    completedItemIdList = Array.from(completedItemIds)
    initialSelectedItemId =
      getNextIncompleteLearningPathItem(items, completedItemIds)?.id ?? items[items.length - 1]?.id ?? null
  }

  return (
    <>
      <Navigation />
      <main className="min-h-screen bg-[#ffffff]">
        {showRealContent ? (
          <>
            <LearningPathLessonPage
              chapter={chapter}
              lesson={displayLesson}
              items={items}
              nextLesson={nextLesson}
              initialSelectedItemId={initialSelectedItemId}
              completedItemIds={completedItemIdList}
              isPremium={access.isPremium}
              itemGate="open"
            />
            {items.length === 0 ? <MarkLearningPathLessonProgress lessonId={lesson.id} /> : null}
          </>
        ) : (
          <LearningPathLessonLockedPreview chapter={chapter} lesson={displayLesson} />
        )}
      </main>
    </>
  )
}
