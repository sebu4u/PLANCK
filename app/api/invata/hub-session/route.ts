import { NextRequest, NextResponse } from "next/server"
import { logger } from "@/lib/logger"
import { resolveLearningPathHubChapterSplit } from "@/lib/learning-path-free-plan"
import {
  getLearningPathHubLessonsByChapterIds,
  getLearningPathLessonItemCountsByLessonIds,
  getStartedLearningPathChapterLastActivityById,
  getUserPersonalizedLearningPathHubChapters,
} from "@/lib/supabase-learning-paths"
import {
  getCachedPublicLearningPathHubCatalog,
  getCachedPublicLearningPathLessonItemCounts,
} from "@/lib/learning-path-hub-cache"
import { getInvataPreferredSubjectForUser, sortLearningPathChaptersForHub } from "@/lib/learning-path-hub-ssr"
import { createClient } from "@/lib/supabase/server"
import { getLearningPathKeySnapshot, lockedOfficialChapterIds } from "@/lib/learning-path-keys"

export const dynamic = "force-dynamic"

function noStoreJson(data: unknown, init?: ResponseInit) {
  const headers = new Headers(init?.headers)
  headers.set("Cache-Control", "no-store")
  return NextResponse.json(data, { ...init, headers })
}

export async function GET(_req: NextRequest) {
  const supabase = await createClient()

  try {
    const [
      {
        data: { user },
        error: userError,
      },
      publicCatalog,
    ] = await Promise.all([supabase.auth.getUser(), getCachedPublicLearningPathHubCatalog()])

    if (userError || !user) {
      return noStoreJson({ error: "Necesită autentificare." }, { status: 401 })
    }

    const [personalizedChapters, preferredSubject, startedLastActivityByChapterId, keySnapshot] = await Promise.all([
      getUserPersonalizedLearningPathHubChapters(user.id, supabase),
      getInvataPreferredSubjectForUser(supabase, user),
      getStartedLearningPathChapterLastActivityById(supabase, user.id),
      getLearningPathKeySnapshot(supabase, user),
    ])

    const personalizedLessonsByChapter = personalizedChapters.length
      ? await getLearningPathHubLessonsByChapterIds(
          personalizedChapters.map((chapter) => chapter.id),
          supabase
        )
      : {}

    const publicChapterIdSet = new Set(publicCatalog.chapters.map((chapter) => chapter.id))
    const catalogChapters = [...personalizedChapters, ...publicCatalog.chapters]
    const lockedChapterIds = lockedOfficialChapterIds(catalogChapters, keySnapshot, true)
    const chapters = sortLearningPathChaptersForHub(
      catalogChapters,
      preferredSubject,
      startedLastActivityByChapterId,
      { lockedChapterIds, unlockedChapterIds: keySnapshot.unlockedChapterIds },
    )
    const lessonsByChapter = {
      ...publicCatalog.lessonsByChapter,
      ...personalizedLessonsByChapter,
    }

    const { visibleChapters, archivedChapters } = resolveLearningPathHubChapterSplit(chapters)

    const visiblePublicLessonIds = visibleChapters
      .filter((chapter) => publicChapterIdSet.has(chapter.id))
      .flatMap((chapter) => (lessonsByChapter[chapter.id] ?? []).map((lesson) => lesson.id))
    const visiblePersonalizedLessonIds = visibleChapters
      .filter((chapter) => !publicChapterIdSet.has(chapter.id))
      .flatMap((chapter) => (lessonsByChapter[chapter.id] ?? []).map((lesson) => lesson.id))

    const [publicItemCounts, personalizedItemCounts] = await Promise.all([
      getCachedPublicLearningPathLessonItemCounts(visiblePublicLessonIds),
      getLearningPathLessonItemCountsByLessonIds(visiblePersonalizedLessonIds, supabase),
    ])
    const itemCountsByLessonId = { ...publicItemCounts, ...personalizedItemCounts }

    const lessonProgressByLessonId: Record<string, { completed: number; total: number }> = {}
    for (const lessonId of [...visiblePublicLessonIds, ...visiblePersonalizedLessonIds]) {
      const total = itemCountsByLessonId[lessonId] ?? 0
      lessonProgressByLessonId[lessonId] = { completed: 0, total }
    }

    return noStoreJson({
      chapters: visibleChapters,
      archivedChapters,
      lessonsByChapter,
      lockedChapterIds,
      unlockedChapterIds: keySnapshot.unlockedChapterIds,
      spareKeys: keySnapshot.spareKeys,
      unlimitedKeys: keySnapshot.unlimitedKeys,
      lessonProgressByLessonId,
      preferredSubject,
      startedLastActivityByChapterId,
    })
  } catch (error) {
    logger.error("[invata/hub-session] load failed:", error)
    return noStoreJson({ error: "Nu am putut încărca traseele tale." }, { status: 500 })
  }
}
