import type { SupabaseClient, User } from "@supabase/supabase-js"
import { withChapterIllustration } from "@/lib/learning-path-images"
import { isAdmin } from "@/lib/admin-check"
import { ONBOARDING_CUSTOM_LESSON_CHAPTER_SLUG } from "@/lib/onboarding-custom-lesson"
import {
  PLAN_PROPERTY_PRIORITY,
  isPaidPlan,
  resolvePlanFromCandidates,
} from "@/lib/subscription-plan"

export interface LearningPathActor {
  userId: string
  isAdmin: boolean
  isDev: boolean
  isPremium: boolean
  isPaid: boolean
}

export interface LearningPathKeySnapshot {
  unlockedChapterIds: string[]
  grantCount: number
  spareKeys: number | null
  unlimitedKeys: boolean
  needsFirstPathPick: boolean
  isAdmin: boolean
  isDev: boolean
  homeworkChapterIds: string[]
}

export const EMPTY_LEARNING_PATH_KEY_SNAPSHOT: LearningPathKeySnapshot = {
  unlockedChapterIds: [],
  grantCount: 0,
  spareKeys: 0,
  unlimitedKeys: false,
  needsFirstPathPick: false,
  isAdmin: false,
  isDev: false,
  homeworkChapterIds: [],
}

export interface FirstPathChoice {
  key: string
  chapterId: string
  slug: string
  title: string
  iconUrl: string | null
  topics: string
  lessonCount: number
  itemCount: number
}

const FIRST_PATH_CHOICES = [
  {
    key: "cinematica",
    title: "Cinematică",
    topics: "Mișcare, viteză și accelerație",
    slugs: ["cinematica-punctului-material", "cinematica"],
  },
  {
    key: "dinamica",
    title: "Dinamică",
    topics: "Forțe și legile lui Newton",
    slugs: ["dinamica"],
  },
  {
    key: "termodinamica",
    title: "Termodinamică",
    topics: "Gaze, căldură și lucru mecanic",
    slugs: ["termodinamica"],
  },
  {
    key: "circuite",
    title: "Circuite electrice",
    topics: "Curent, tensiune și rezistență",
    slugs: ["circuite-electrice"],
  },
  {
    key: "optica",
    title: "Optică geometrică",
    topics: "Reflexie, refracție și lentile",
    slugs: ["optica-geometrica"],
  },
] as const

/** Chei primite la cont nou: una pentru primul traseu, una de folosit oricând. */
export const STARTER_LEARNING_PATH_KEYS = 2

export function spareLearningPathKeys(grantCount: number, unlockCount: number): number {
  return Math.max(0, STARTER_LEARNING_PATH_KEYS + grantCount - unlockCount)
}

export function isKeyGatedChapter(
  chapter: { slug?: string | null; is_personalized?: boolean | null } | null | undefined,
): boolean {
  if (!chapter) return false
  if (chapter.is_personalized === true) return false
  if ((chapter.slug ?? "").toLowerCase() === ONBOARDING_CUSTOM_LESSON_CHAPTER_SLUG) return false
  return true
}

export function lockedOfficialChapterIds(
  chapters: Array<{ id: string; slug?: string | null; is_personalized?: boolean | null }>,
  snapshot: LearningPathKeySnapshot,
  hasUser: boolean,
): string[] {
  if (snapshot.isAdmin || snapshot.isDev) return []
  const unlocked = new Set(snapshot.unlockedChapterIds)
  const homework = new Set(snapshot.homeworkChapterIds)
  return chapters
    .filter((chapter) => {
      if (!isKeyGatedChapter(chapter)) return false
      if (homework.has(chapter.id)) return false
      if (!hasUser) return true
      return !unlocked.has(chapter.id)
    })
    .map((chapter) => chapter.id)
}

export async function getLearningPathActor(
  supabase: SupabaseClient,
  user: User,
): Promise<LearningPathActor> {
  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin, is_dev, plan, plus_months_remaining")
    .eq("user_id", user.id)
    .maybeSingle()

  const appMetadata = (user.app_metadata as Record<string, unknown>) ?? {}
  const candidates: unknown[] = [profile?.plan]
  PLAN_PROPERTY_PRIORITY.forEach((prop) => {
    candidates.push(appMetadata[prop])
  })

  const plan = resolvePlanFromCandidates(candidates)
  const plusMonthsRemaining = Number(profile?.plus_months_remaining ?? 0)

  return {
    userId: user.id,
    isAdmin: profile?.is_admin === true || isAdmin(user),
    isDev: profile?.is_dev === true,
    isPremium: plan === "premium",
    isPaid: isPaidPlan(plan) || plusMonthsRemaining > 0,
  }
}

export async function getHomeworkChapterIds(
  supabase: SupabaseClient,
  userId: string,
  statuses: Array<"published" | "closed">,
): Promise<string[]> {
  const { data: memberships, error: membershipError } = await supabase
    .from("classroom_members")
    .select("classroom_id")
    .eq("user_id", userId)
    .eq("role", "student")

  if (membershipError || !memberships?.length) return []

  const classroomIds = memberships
    .map((row) => (typeof row.classroom_id === "string" ? row.classroom_id : ""))
    .filter(Boolean)
  if (classroomIds.length === 0) return []

  const { data, error } = await supabase
    .from("assignments")
    .select("learning_path_chapter_id")
    .in("classroom_id", classroomIds)
    .in("status", statuses)
    .eq("kind", "homework")
    .not("learning_path_chapter_id", "is", null)

  if (error || !data) return []

  return [
    ...new Set(
      data
        .map((row) => (typeof row.learning_path_chapter_id === "string" ? row.learning_path_chapter_id : ""))
        .filter(Boolean),
    ),
  ]
}

export async function getLearningPathKeySnapshot(
  supabase: SupabaseClient,
  user: User,
): Promise<LearningPathKeySnapshot> {
  const actor = await getLearningPathActor(supabase, user)
  const [unlocksResult, grantsResult, homeworkChapterIds] = await Promise.all([
    supabase.from("user_learning_path_unlocks").select("chapter_id").eq("user_id", user.id),
    supabase
      .from("user_learning_path_key_grants")
      .select("chapter_id", { count: "exact", head: true })
      .eq("user_id", user.id),
    getHomeworkChapterIds(supabase, user.id, ["published"]),
  ])

  const unlockedChapterIds = (unlocksResult.data ?? [])
    .map((row) => (typeof row.chapter_id === "string" ? row.chapter_id : ""))
    .filter(Boolean)
  const grantCount = Number(grantsResult.count ?? 0)
  const unlimitedKeys = actor.isAdmin || actor.isDev || actor.isPaid

  return {
    unlockedChapterIds,
    grantCount,
    spareKeys: unlimitedKeys ? null : spareLearningPathKeys(grantCount, unlockedChapterIds.length),
    unlimitedKeys,
    needsFirstPathPick: !actor.isAdmin && !actor.isDev && unlockedChapterIds.length === 0,
    isAdmin: actor.isAdmin,
    isDev: actor.isDev,
    homeworkChapterIds,
  }
}

export async function getFirstPathChoices(supabase: SupabaseClient): Promise<FirstPathChoice[]> {
  const slugs = FIRST_PATH_CHOICES.flatMap((choice) => [...choice.slugs])
  const { data, error } = await supabase
    .from("learning_path_chapters")
    .select("id, slug, icon_url")
    .in("slug", slugs)
    .eq("is_active", true)

  if (error || !data) return []

  const bySlug = new Map(
    data
      .filter((row): row is { id: string; slug: string; icon_url: string | null } =>
        typeof row.id === "string" && typeof row.slug === "string",
      )
      .map((row) => [row.slug.toLowerCase(), row]),
  )

  const matches: Omit<FirstPathChoice, "lessonCount" | "itemCount">[] = []
  for (const choice of FIRST_PATH_CHOICES) {
    const match = choice.slugs
      .map((slug) => bySlug.get(slug.toLowerCase()))
      .find((row): row is { id: string; slug: string; icon_url: string | null } => Boolean(row))
    if (!match) continue
    matches.push({
      key: choice.key,
      chapterId: match.id,
      slug: match.slug,
      title: choice.title,
      topics: choice.topics,
      iconUrl: withChapterIllustration(match).icon_url,
    })
  }

  const lessonIdsByChapter = new Map<string, string[]>()
  if (matches.length > 0) {
    const { data: lessons } = await supabase
      .from("learning_path_lessons")
      .select("id, chapter_id")
      .in(
        "chapter_id",
        matches.map((choice) => choice.chapterId),
      )
      .eq("is_active", true)
    for (const row of lessons ?? []) {
      const chapterId = typeof row.chapter_id === "string" ? row.chapter_id : ""
      const lessonId = typeof row.id === "string" ? row.id : ""
      if (!chapterId || !lessonId) continue
      const ids = lessonIdsByChapter.get(chapterId) ?? []
      ids.push(lessonId)
      lessonIdsByChapter.set(chapterId, ids)
    }
  }

  const itemCountByLesson = new Map<string, number>()
  const lessonIds = [...lessonIdsByChapter.values()].flat()
  if (lessonIds.length > 0) {
    const { data: items } = await supabase
      .from("learning_path_lesson_items")
      .select("lesson_id")
      .in("lesson_id", lessonIds)
      .eq("is_active", true)
    for (const row of items ?? []) {
      const lessonId = typeof row.lesson_id === "string" ? row.lesson_id : ""
      if (!lessonId) continue
      itemCountByLesson.set(lessonId, (itemCountByLesson.get(lessonId) ?? 0) + 1)
    }
  }

  return matches.map((choice) => {
    const lessonIdsForChapter = lessonIdsByChapter.get(choice.chapterId) ?? []
    const itemCount = lessonIdsForChapter.reduce(
      (sum, lessonId) => sum + (itemCountByLesson.get(lessonId) ?? 0),
      0,
    )
    return {
      ...choice,
      lessonCount: lessonIdsForChapter.filter((id) => itemCountByLesson.has(id)).length,
      itemCount,
    }
  }).filter((choice) => choice.itemCount > 0)
}

export async function isLearningPathChapterUnlocked(
  supabase: SupabaseClient,
  userId: string,
  chapterId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from("user_learning_path_unlocks")
    .select("chapter_id")
    .eq("user_id", userId)
    .eq("chapter_id", chapterId)
    .maybeSingle()
  return Boolean(data)
}
