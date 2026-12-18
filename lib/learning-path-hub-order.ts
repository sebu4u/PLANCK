import {
  getInvataSubjectForChapter,
  type InvataSubjectId,
} from "@/lib/invata-config"
import type { LearningPathHubChapter } from "@/lib/supabase-learning-paths"

function preferredInvataSubjectRank(
  chapter: LearningPathHubChapter,
  preferredSubject: InvataSubjectId | null,
): number {
  if (!preferredSubject) return 0
  return getInvataSubjectForChapter(chapter) === preferredSubject ? 0 : 1
}

export interface LearningPathHubSortOptions {
  lockedChapterIds?: Iterable<string>
  /** Chapters the user spent a key on. They stay above every subject group. */
  unlockedChapterIds?: Iterable<string>
  pinnedChapterId?: string | null
}

/**
 * Hub chapter order: the path just unlocked from the dashboard picker first,
 * then every path the user has unlocked (any subject), then remaining unlocked
 * paths before locked ones. Inside each group: started paths (most recent
 * activity), then the preferred subject, then personalized chapters, then
 * `order_index`.
 */
export function sortLearningPathChaptersForHub(
  chapters: LearningPathHubChapter[],
  preferredSubject: InvataSubjectId | null = null,
  startedLastActivityByChapterId: Record<string, number> = {},
  options?: LearningPathHubSortOptions,
): LearningPathHubChapter[] {
  const locked = new Set(options?.lockedChapterIds ?? [])
  const unlocked = new Set(options?.unlockedChapterIds ?? [])
  const pinnedChapterId = options?.pinnedChapterId ?? null

  return [...chapters].sort((a, b) => {
    if (pinnedChapterId) {
      if (a.id === pinnedChapterId && b.id !== pinnedChapterId) return -1
      if (b.id === pinnedChapterId && a.id !== pinnedChapterId) return 1
    }

    if (unlocked.size > 0) {
      const aUnlocked = unlocked.has(a.id)
      const bUnlocked = unlocked.has(b.id)
      if (aUnlocked !== bUnlocked) return aUnlocked ? -1 : 1
    }

    if (locked.size > 0) {
      const aLocked = locked.has(a.id)
      const bLocked = locked.has(b.id)
      if (aLocked !== bLocked) return aLocked ? 1 : -1
    }

    const aStartedAt = startedLastActivityByChapterId[a.id] ?? 0
    const bStartedAt = startedLastActivityByChapterId[b.id] ?? 0
    const aStarted = aStartedAt > 0
    const bStarted = bStartedAt > 0
    if (aStarted !== bStarted) return aStarted ? -1 : 1
    if (aStarted && bStarted && aStartedAt !== bStartedAt) return bStartedAt - aStartedAt

    const subjectRank =
      preferredInvataSubjectRank(a, preferredSubject) -
      preferredInvataSubjectRank(b, preferredSubject)
    if (subjectRank !== 0) return subjectRank

    const aPersonalized = a.is_personalized === true
    const bPersonalized = b.is_personalized === true
    if (aPersonalized !== bPersonalized) return aPersonalized ? -1 : 1

    if (aPersonalized && bPersonalized) {
      return Date.parse(b.created_at) - Date.parse(a.created_at)
    }

    return a.order_index - b.order_index
  })
}

export function sortPathCatalog(chapters: LearningPathHubChapter[], locked: ReadonlySet<string>) {
  return [...chapters].sort((a, b) =>
    Number(locked.has(a.id)) - Number(locked.has(b.id)) || a.order_index - b.order_index
  )
}
