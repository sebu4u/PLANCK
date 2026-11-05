import type { Metadata } from "next"
import { Navigation } from "@/components/navigation"
import { generateMetadata } from "@/lib/metadata"
import { learningPathsHubStructuredData } from "@/lib/structured-data"
import { StructuredData } from "@/components/structured-data"
import {
  getLearningPathLessonItemCountsByLessonIds,
  getStartedLearningPathChapterLastActivityById,
} from "@/lib/supabase-learning-paths"
import {
  getCachedPublicLearningPathHubCatalog,
  getCachedPublicLearningPathLessonItemCounts,
} from "@/lib/learning-path-hub-cache"
import {
  getInvataPreferredSubjectForUser,
  loadSsrPersonalizedLearningPathHub,
  sortLearningPathChaptersForHub,
} from "@/lib/learning-path-hub-ssr"
import { createClient } from "@/lib/supabase/server"
import { InvataChapterImageLoadProvider } from "@/components/invata/invata-chapter-image-load-context"
import { InvataHubNavProvider } from "@/components/invata/invata-hub-nav-context"
import { InvataPremiumUpgradeBanner } from "@/components/invata/invata-premium-upgrade-banner"
import { InvataHubPageClient } from "@/components/invata/invata-hub-page-client"
import { resolveLearningPathHubChapterSplit } from "@/lib/learning-path-free-plan"
import {
  EMPTY_LEARNING_PATH_KEY_SNAPSHOT,
  getLearningPathKeySnapshot,
  lockedOfficialChapterIds,
} from "@/lib/learning-path-keys"

export const metadata: Metadata = generateMetadata("learning-paths")
// The page renders user-specific personalized chapters when authenticated, so it cannot
// be statically cached. The public catalog + item counts are still cached via
// unstable_cache inside learning-path-hub-cache.ts.
export const dynamic = "force-dynamic"

export default async function InvataPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const resolvedSearchParams = await searchParams
  const deblocatSlug = typeof resolvedSearchParams.deblocat === "string" ? resolvedSearchParams.deblocat : null

  // Personalized chapters for the signed-in user are loaded in the same SSR pass so
  // they render together with the premade chapters, instead of popping in later.
  const [publicCatalog, personalizedHub, preferredSubject, startedLastActivityByChapterId, keySnapshot] =
    await Promise.all([
      getCachedPublicLearningPathHubCatalog(),
      loadSsrPersonalizedLearningPathHub(supabase, user),
      getInvataPreferredSubjectForUser(supabase, user),
      user
        ? getStartedLearningPathChapterLastActivityById(supabase, user.id)
        : Promise.resolve<Record<string, number>>({}),
      user ? getLearningPathKeySnapshot(supabase, user) : Promise.resolve(EMPTY_LEARNING_PATH_KEY_SNAPSHOT),
    ])

  const catalogChapters = [...personalizedHub.chapters, ...publicCatalog.chapters]
  const lockedChapterIds = lockedOfficialChapterIds(catalogChapters, keySnapshot, Boolean(user))
  const pinnedChapterId =
    catalogChapters.find((chapter) => (chapter.slug ?? "").toLowerCase() === (deblocatSlug ?? "").toLowerCase())?.id ??
    null

  const allChapters = sortLearningPathChaptersForHub(
    catalogChapters,
    preferredSubject,
    startedLastActivityByChapterId,
    { lockedChapterIds, unlockedChapterIds: keySnapshot.unlockedChapterIds, pinnedChapterId },
  )
  const allLessonsByChapter = {
    ...publicCatalog.lessonsByChapter,
    ...personalizedHub.lessonsByChapter,
  }

  const { visibleChapters, archivedChapters } = resolveLearningPathHubChapterSplit(allChapters)

  const visiblePublicLessonIds = visibleChapters
    .filter((chapter) => chapter.is_personalized !== true)
    .flatMap((chapter) => (allLessonsByChapter[chapter.id] ?? []).map((lesson) => lesson.id))
  const visiblePersonalizedLessonIds = visibleChapters
    .filter((chapter) => chapter.is_personalized === true)
    .flatMap((chapter) => (allLessonsByChapter[chapter.id] ?? []).map((lesson) => lesson.id))

  const publicItemCounts = await getCachedPublicLearningPathLessonItemCounts(visiblePublicLessonIds)
  const personalizedItemCounts =
    visiblePersonalizedLessonIds.length > 0
      ? await getLearningPathLessonItemCountsByLessonIds(
          visiblePersonalizedLessonIds,
          supabase,
        )
      : {}
  const itemCountsByLessonId = { ...publicItemCounts, ...personalizedItemCounts }

  const lessonProgressByLessonId: Record<string, { completed: number; total: number }> = {}
  for (const lessonId of [...visiblePublicLessonIds, ...visiblePersonalizedLessonIds]) {
    const total = itemCountsByLessonId[lessonId] ?? 0
    lessonProgressByLessonId[lessonId] = { completed: 0, total }
  }

  return (
    <InvataHubNavProvider chapters={visibleChapters}>
      <InvataChapterImageLoadProvider chapterCount={visibleChapters.length}>
        <StructuredData data={learningPathsHubStructuredData} id="learning-paths-hub" />
        <Navigation />
        <InvataHubPageClient
          chapters={visibleChapters}
          archivedChapters={archivedChapters}
          lessonsByChapter={allLessonsByChapter}
          lockedChapterIds={lockedChapterIds}
          unlockedChapterIds={keySnapshot.unlockedChapterIds}
          spareKeys={keySnapshot.spareKeys}
          unlimitedKeys={keySnapshot.unlimitedKeys}
          lessonProgressByLessonId={lessonProgressByLessonId}
          preferredSubject={preferredSubject}
          startedLastActivityByChapterId={startedLastActivityByChapterId}
        />
        <InvataPremiumUpgradeBanner />
      </InvataChapterImageLoadProvider>
    </InvataHubNavProvider>
  )
}
