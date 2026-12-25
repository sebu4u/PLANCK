import type { LearningPathChapter } from "@/lib/supabase-learning-paths"
import type { LearningPathAccess } from "@/lib/learning-path-access"

// Keep direct, unselected lesson URLs on their existing redirect path.
// This flag records intent only. Authorization always checks the chapter and lesson.
export const demoCookie = "planck_demo_selected"
export function selectDemo() {
  document.cookie = demoCookie + "=1; Path=/; SameSite=Lax"
}
export async function isGuestDemo(
  access: LearningPathAccess, chapter: LearningPathChapter, lessonId: string,
  firstLesson: () => Promise<string | undefined>,
) {
  if (access.userId || access.mode !== "browse" || !access.needsAuth || !chapter.is_active ||
    chapter.is_hidden || chapter.is_personalized || chapter.generated_by_user_id) return false
  return lessonId === await firstLesson()
}
