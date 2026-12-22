import { todayPathLesson } from "@/lib/daily-path-lesson"
import type { SupabaseClient, User } from "@supabase/supabase-js"
import { ONBOARDING_CUSTOM_LESSON_CHAPTER_SLUG } from "@/lib/onboarding-custom-lesson"
import { createClient } from "@/lib/supabase/server"
import {
  getHomeworkChapterIds,
  getLearningPathActor,
  isKeyGatedChapter,
  isLearningPathChapterUnlocked,
} from "@/lib/learning-path-keys"

export type LearningPathAccessMode = "full" | "browse" | "locked"

export interface LearningPathAccess {
  mode: LearningPathAccessMode
  userId: string | null
  isAdmin: boolean
  isDev: boolean
  isPremium?: boolean
  /** Guest on an official path: unlocking requires an account. */
  dailyLimit?: "available" | "used" | "blocked"
  needsAuth: boolean
}

interface ChapterLike {
  id?: string | null
  slug: string | null
  generated_by_user_id?: string | null
  is_personalized?: boolean | null
}

function accessResult(
  mode: LearningPathAccessMode,
  userId: string | null,
  flags: { isAdmin?: boolean; isDev?: boolean; needsAuth?: boolean } = {},
): LearningPathAccess {
  return {
    mode,
    userId,
    isAdmin: flags.isAdmin === true,
    isDev: flags.isDev === true,
    needsAuth: flags.needsAuth === true,
  }
}

/**
 * Access for one learning-path chapter.
 *
 * - `full`: items open. Admin, dev, onboarding, the owner's personalized path,
 *   a chapter assigned as homework, or a path the user has unlocked.
 * - `browse`: catalog preview only. Lessons and items require an unlock.
 * - `locked`: someone else's personalized path. Placeholder only.
 *
 * A paid plan does not skip the lock. It only lets the user unlock any official path.
 */
export async function getLearningPathAccess(
  chapter?: ChapterLike | null,
  lessonId?: string,
): Promise<LearningPathAccess> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return getLearningPathAccessForUser(supabase, user, chapter, lessonId)
}

export async function getLearningPathAccessForUser(
  supabase: SupabaseClient,
  user: User | null,
  chapter?: ChapterLike | null,
  lessonId?: string,
): Promise<LearningPathAccess> {
  if (chapter?.slug === ONBOARDING_CUSTOM_LESSON_CHAPTER_SLUG) {
    const access = accessResult("full", user?.id ?? null)
    if (user && lessonId) access.isPremium = (await getLearningPathActor(supabase, user)).isPremium
    return access
  }

  if (!user) {
    if (isKeyGatedChapter(chapter)) {
      return accessResult("browse", null, { needsAuth: true })
    }
    return accessResult("locked", null)
  }

  const actor = await getLearningPathActor(supabase, user)

  if (actor.isAdmin) {
    return { ...accessResult("full", user.id, { isAdmin: true, isDev: actor.isDev }), isPremium: actor.isPremium }
  }

  if (actor.isDev) {
    return { ...accessResult("full", user.id, { isDev: true }), isPremium: actor.isPremium }
  }

  const fullAccess = async (): Promise<LearningPathAccess> => {
    const access = accessResult("full", user.id)
    access.isPremium = actor.isPremium
    if (!lessonId || actor.isPaid) return access
    const completed = await todayPathLesson(user.id)
    access.dailyLimit = !completed ? "available" : completed === lessonId ? "used" : "blocked"
    return access
  }

  if (chapter?.is_personalized === true && chapter.generated_by_user_id === user.id) {
    return fullAccess()
  }

  if (chapter?.id) {
    const homeworkChapterIds = await getHomeworkChapterIds(supabase, user.id, ["published"])
    if (homeworkChapterIds.includes(chapter.id)) {
      return fullAccess()
    }
  }

  if (!isKeyGatedChapter(chapter)) {
    return accessResult("locked", user.id)
  }

  if (chapter?.id && (await isLearningPathChapterUnlocked(supabase, user.id, chapter.id))) {
    return fullAccess()
  }

  return accessResult("browse", user.id)
}

/**
 * True when the viewer can open learning-path items without a per-path unlock
 * (admin or dev). Paid plans still unlock path by path.
 */
export async function canViewLearningPathContent(): Promise<boolean> {
  const access = await getLearningPathAccess(null)
  return access.mode === "full"
}
