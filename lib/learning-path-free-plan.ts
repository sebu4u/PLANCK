import { learningPathHasArchiveTag } from "@/lib/learning-path-tags"

/** Capitole accesibile în preview gratuit (plan free + vizitator neautentificat). */
export const FREE_PREVIEW_LEARNING_PATH_CHAPTER_SLUGS = [
  "cinematica",
  "cinematica-punctului-material",
  "dinamica",
  "optica-geometrica",
  "termodinamica",
  "circuite-electrice",
  "introducere-matematica",
  "introducere-python",
  "onboarding-personalizat",
] as const

export const FREE_LEARNING_PATH_CHAPTER_SLUG = "cinematica"
/** Trasee personalizate generate de un user free (cont obligatoriu). */
export const FREE_PLAN_PERSONALIZED_LEARNING_PATH_LIMIT = 1

/** Aliasuri pentru slug-ul principal de cinematică (redirect / onboarding). */
export const FREE_PREVIEW_CHAPTER_SLUG_ALIASES = ["cinematica-punctului-material"] as const

export function isFreePreviewLearningPathChapterSlug(slug: string | null): boolean {
  if (!slug) return false
  const normalized = slug.toLowerCase()
  return (FREE_PREVIEW_LEARNING_PATH_CHAPTER_SLUGS as readonly string[]).some(
    (freeSlug) => freeSlug.toLowerCase() === normalized
  )
}

export interface FreePlanHubChapterSplitInput {
  is_personalized?: boolean | null
  order_index: number
  slug?: string | null
  title?: string | null
  materie?: string | null
  problem_category?: string | null
  tags?: string[] | null
}

/**
 * Traseele cu tag-ul rezervat `arhiva` apar în arhivă pe /invata; restul rămân în listă.
 */
export function resolveLearningPathHubChapterSplit<T extends FreePlanHubChapterSplitInput>(
  chapters: T[],
): { visibleChapters: T[]; archivedChapters: T[] } {
  const visibleChapters: T[] = []
  const archivedChapters: T[] = []

  for (const chapter of chapters) {
    if (learningPathHasArchiveTag(chapter.tags)) {
      archivedChapters.push(chapter)
    } else {
      visibleChapters.push(chapter)
    }
  }

  return { visibleChapters, archivedChapters }
}
