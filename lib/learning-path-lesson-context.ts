import type { SupabaseClient, User } from "@supabase/supabase-js"
import { createAdminClient } from "@/lib/supabaseAdmin"
import {
  getLearningPathChapterById,
  getLearningPathChapterBySlug,
  getLearningPathLessonById,
  getLearningPathLessonBySlug,
  isUuid,
} from "@/lib/supabase-learning-paths"

async function resolveOwnedPersonalizedLessonContext(
  chapterSlug: string,
  lessonSlug: string,
  userId: string,
): Promise<{
  chapter: Awaited<ReturnType<typeof getLearningPathChapterBySlug>>
  lesson: Awaited<ReturnType<typeof getLearningPathLessonBySlug>>
  client: SupabaseClient | null
}> {
  const admin = createAdminClient()
  const chapterQuery = admin
    .from("learning_path_chapters")
    .select("*")
    .eq("generated_by_user_id", userId)
    .eq("is_personalized", true)
    .eq("is_active", true)

  const { data: chapter, error: chapterError } = isUuid(chapterSlug)
    ? await chapterQuery.eq("id", chapterSlug.trim()).maybeSingle()
    : await chapterQuery.eq("slug", chapterSlug.trim()).maybeSingle()

  if (chapterError || !chapter) {
    return { chapter: null, lesson: null, client: null }
  }

  const lessonQuery = admin
    .from("learning_path_lessons")
    .select("*")
    .eq("chapter_id", chapter.id)
    .eq("is_active", true)

  const { data: lesson, error: lessonError } = isUuid(lessonSlug)
    ? await lessonQuery.eq("id", lessonSlug.trim()).maybeSingle()
    : await lessonQuery.eq("slug", lessonSlug.trim()).maybeSingle()

  if (lessonError || !lesson) {
    return { chapter: null, lesson: null, client: null }
  }

  return { chapter, lesson, client: admin }
}

export async function resolveLearningPathLesson(
  supabase: SupabaseClient,
  user: User | null,
  chapterSlug: string,
  lessonSlug: string,
) {
  let contentClient: SupabaseClient = supabase
  let chapter = isUuid(chapterSlug)
    ? await getLearningPathChapterById(chapterSlug, supabase)
    : await getLearningPathChapterBySlug(chapterSlug, supabase)

  let lesson = null
  if (chapter) {
    lesson = isUuid(lessonSlug)
      ? await getLearningPathLessonById(lessonSlug, supabase)
      : await getLearningPathLessonBySlug(chapterSlug, lessonSlug, supabase)
  }

  if ((!chapter || !lesson || lesson.chapter_id !== chapter.id) && user) {
    const ownedPersonalized = await resolveOwnedPersonalizedLessonContext(
      chapterSlug,
      lessonSlug,
      user.id,
    )
    if (ownedPersonalized.chapter && ownedPersonalized.lesson && ownedPersonalized.client) {
      chapter = ownedPersonalized.chapter
      lesson = ownedPersonalized.lesson
      contentClient = ownedPersonalized.client
    }
  }

  return { chapter, lesson, contentClient }
}
