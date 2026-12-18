import { MobileTabPage } from "@/components/mobile-tab-pages"
import type { Metadata } from "next"
import { Navigation } from "@/components/navigation"
import { generateMetadata } from "@/lib/metadata"
import { learningPathsHubStructuredData } from "@/lib/structured-data"
import { StructuredData } from "@/components/structured-data"
import { PracticePathMenu } from "@/components/exerseaza/practice-path-menu"
import { sortPathCatalog } from "@/lib/learning-path-hub-order"
import { getLearningPathLessonItemCountsByLessonIds } from "@/lib/supabase-learning-paths"
import {
  getCachedPublicLearningPathHubCatalog,
  getCachedPublicLearningPathLessonItemCounts,
} from "@/lib/learning-path-hub-cache"
import { loadSsrPersonalizedLearningPathHub } from "@/lib/learning-path-hub-ssr"
import { createClient } from "@/lib/supabase/server"
import { InvataChapterImageLoadProvider } from "@/components/invata/invata-chapter-image-load-context"
import { InvataHubNavProvider } from "@/components/invata/invata-hub-nav-context"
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

export default async function InvataPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  // Personalized chapters for the signed-in user are loaded in the same SSR pass so
  // they render together with the premade chapters, instead of popping in later.
  const [publicCatalog, personalizedHub, keySnapshot] =
    await Promise.all([
      getCachedPublicLearningPathHubCatalog(),
      loadSsrPersonalizedLearningPathHub(supabase, user),
      user ? getLearningPathKeySnapshot(supabase, user) : Promise.resolve(EMPTY_LEARNING_PATH_KEY_SNAPSHOT),
    ])

  const catalogChapters = [...personalizedHub.chapters, ...publicCatalog.chapters]
  const lockedChapterIds = lockedOfficialChapterIds(catalogChapters, keySnapshot, Boolean(user))
  const allChapters = sortPathCatalog(catalogChapters, new Set(lockedChapterIds))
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

  const [publicItemCounts, personalizedItemCounts] = await Promise.all([
    getCachedPublicLearningPathLessonItemCounts(visiblePublicLessonIds),
    visiblePersonalizedLessonIds.length
      ? getLearningPathLessonItemCountsByLessonIds(visiblePersonalizedLessonIds, supabase)
      : {},
  ])
  const itemCountsByLessonId: Record<string, number> = { ...publicItemCounts, ...personalizedItemCounts }

  const lessonProgressByLessonId: Record<string, { completed: number; total: number }> = {}
  for (const lessonId of [...visiblePublicLessonIds, ...visiblePersonalizedLessonIds]) {
    const total = itemCountsByLessonId[lessonId] ?? 0
    lessonProgressByLessonId[lessonId] = { completed: 0, total }
  }

  return (
    <MobileTabPage href="/invata">
      <InvataHubNavProvider chapters={visibleChapters}>
        <InvataChapterImageLoadProvider chapterCount={visibleChapters.length}>
          <StructuredData data={learningPathsHubStructuredData} id="learning-paths-hub" />
          <Navigation mobileStudyMenu={user && <PracticePathMenu />} />
          <InvataHubPageClient
            chapters={visibleChapters}
            archivedChapters={archivedChapters}
            lessonsByChapter={allLessonsByChapter}
            lockedChapterIds={lockedChapterIds}
            spareKeys={keySnapshot.spareKeys}
            unlimitedKeys={keySnapshot.unlimitedKeys}
            lessonProgressByLessonId={lessonProgressByLessonId}
          />
        </InvataChapterImageLoadProvider>
      </InvataHubNavProvider>
    </MobileTabPage>
  )
}
