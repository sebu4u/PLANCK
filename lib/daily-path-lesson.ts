import "server-only"
import { createAdminClient } from "@/lib/supabaseAdmin"
import { bucharestLocalToIso, isoToBucharestLocalParts } from "@/lib/pregatire/dates"
import { ONBOARDING_CUSTOM_LESSON_CHAPTER_SLUG } from "@/lib/onboarding-custom-lesson"

// Scope the privileged query to the authenticated actor. Personalized lessons may
// be hidden by catalog RLS, but they still count across paths.
export async function todayPathLesson(userId: string, now = new Date()): Promise<string | null> {
  const { start, end } = dailyLessonWindow(now)
  const { data, error } = await createAdminClient()
    .from("user_learning_path_lesson_progress")
    .select("lesson_id, learning_path_lessons!inner(learning_path_chapters!inner(slug))")
    .eq("user_id", userId)
    .gte("completed_at", start)
    .lt("completed_at", end)
    .order("completed_at", { ascending: true })
  if (error) throw error
  return data?.find(row => {
    const lesson = Array.isArray(row.learning_path_lessons) ? row.learning_path_lessons[0] : row.learning_path_lessons
    const chapters = lesson?.learning_path_chapters
    return (Array.isArray(chapters) ? chapters[0] : chapters)?.slug !== ONBOARDING_CUSTOM_LESSON_CHAPTER_SLUG
  })?.lesson_id ?? null
}

export function dailyLessonWindow(now: Date) {
  const { date } = isoToBucharestLocalParts(now.toISOString())
  const tomorrow = new Date(Date.parse(date) + 86400000).toISOString().slice(0, 10)
  return {
    start: bucharestLocalToIso(date, "00:00"),
    end: bucharestLocalToIso(tomorrow, "00:00"),
  }
}
