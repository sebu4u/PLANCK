import type { SupabaseClient, User } from "@supabase/supabase-js"
import { getLatestSubmittedDiagnostic } from "@/lib/diagnostic/load"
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
  /** Guest on an official path: the lesson list is visible, opening an item requires an account. */
  needsAuth: boolean
}

interface ChapterLike {
  id?: string | null
  slug: string | null
  generated_by_user_id?: string | null
  is_personalized?: boolean | null
}

interface LessonLike {
  id?: string | null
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
 *   a chapter assigned as homework, a path the user has unlocked, or the
 *   specific lesson the user's study plan assigned (the rest of that path stays locked).
 * - `browse`: the lesson and its item list are visible, but items do not open.
 *   Official paths stay here until a key (or an unlimited paid unlock) is spent.
 * - `locked`: someone else's personalized path. Placeholder only.
 *
 * A paid plan does not skip the lock. It only lets the user unlock any official path.
 */
export async function getLearningPathAccess(
  chapter?: ChapterLike | null,
  lesson?: LessonLike | null,
): Promise<LearningPathAccess> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return getLearningPathAccessForUser(supabase, user, chapter, lesson)
}

export async function getLearningPathAccessForUser(
  supabase: SupabaseClient,
  user: User | null,
  chapter?: ChapterLike | null,
  lesson?: LessonLike | null,
): Promise<LearningPathAccess> {
  if (chapter?.slug === ONBOARDING_CUSTOM_LESSON_CHAPTER_SLUG) {
    return accessResult("full", user?.id ?? null)
  }

  if (!user) {
    if (isKeyGatedChapter(chapter)) {
      return accessResult("browse", null, { needsAuth: true })
    }
    return accessResult("locked", null)
  }

  const actor = await getLearningPathActor(supabase, user)

  if (actor.isAdmin) {
    return accessResult("full", user.id, { isAdmin: true, isDev: actor.isDev })
  }

  if (actor.isDev) {
    return accessResult("full", user.id, { isDev: true })
  }

  if (chapter?.is_personalized === true && chapter.generated_by_user_id === user.id) {
    return accessResult("full", user.id)
  }

  if (chapter?.id) {
    const homeworkChapterIds = await getHomeworkChapterIds(supabase, user.id, ["published"])
    if (homeworkChapterIds.includes(chapter.id)) {
      return accessResult("full", user.id)
    }
  }

  if (!isKeyGatedChapter(chapter)) {
    return accessResult("locked", user.id)
  }

  if (chapter?.id && (await isLearningPathChapterUnlocked(supabase, user.id, chapter.id))) {
    return accessResult("full", user.id)
  }

  if (lesson?.id && (await isStudyPlanLesson(supabase, user.id, lesson.id))) {
    return accessResult("full", user.id)
  }

  return accessResult("browse", user.id)
}

/** Lecțiile puse în ultimul plan de studiu se parcurg fără cheie de traseu. */
async function isStudyPlanLesson(
  supabase: SupabaseClient,
  userId: string,
  lessonId: string,
): Promise<boolean> {
  const attempt = await getLatestSubmittedDiagnostic(supabase, userId)
  if (!attempt) return false
  return attempt.studyPlan.some((step) => step.lessonId === lessonId)
}

/**
 * True when the viewer can open learning-path items without a per-path unlock
 * (admin or dev). Paid plans still unlock path by path.
 */
export async function canViewLearningPathContent(): Promise<boolean> {
  const access = await getLearningPathAccess(null)
  return access.mode === "full"
}
