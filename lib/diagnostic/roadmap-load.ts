import type { SupabaseClient } from "@supabase/supabase-js"
import { getLatestSubmittedDiagnostic } from "@/lib/diagnostic/load"
import { buildDiagnosticRoadmap, type DiagnosticRoadmap, type LessonProgressSnapshot } from "@/lib/diagnostic/roadmap"
import {
  getCompletedLearningPathItemIdsForUser,
  getLearningPathLessonItemAggregates,
} from "@/lib/supabase-learning-paths"

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function loadDiagnosticRoadmap(
  client: SupabaseClient,
  userId: string,
): Promise<DiagnosticRoadmap | null> {
  const attempt = await getLatestSubmittedDiagnostic(client, userId)
  if (!attempt) return null

  const lessonIds = [
    ...new Set(
      attempt.studyPlan
        .map((step) => step.lessonId)
        .filter((lessonId): lessonId is string => Boolean(lessonId && UUID_PATTERN.test(lessonId))),
    ),
  ]

  const problemIds = [
    ...new Set(attempt.studyPlan.flatMap((step) => step.problems.map((problem) => problem.id))),
  ]
  const textItemIds = [
    ...new Set(
      attempt.studyPlan
        .map((step) => step.itemId)
        .filter((itemId): itemId is string => Boolean(itemId && UUID_PATTERN.test(itemId))),
    ),
  ]

  const [lessonProgress, passedStepIds, solvedProblemIds, completedItemIds] = await Promise.all([
    loadLessonProgress(client, userId, lessonIds),
    loadPassedStepIds(client, attempt.id),
    loadSolvedProblemIds(client, userId, problemIds),
    textItemIds.length > 0
      ? getCompletedLearningPathItemIdsForUser(client, userId, textItemIds)
      : Promise.resolve([]),
  ])

  return buildDiagnosticRoadmap({
    plan: attempt.studyPlan,
    chapterResults: attempt.chapterResults,
    grade: attempt.grade,
    scoreTotal: attempt.scoreTotal,
    testKey: attempt.testKey,
    lessonProgress,
    passedStepIds,
    solvedProblemIds,
    completedItemIds: new Set(completedItemIds),
  })
}

async function loadSolvedProblemIds(
  client: SupabaseClient,
  userId: string,
  problemIds: string[],
): Promise<Set<string>> {
  if (problemIds.length === 0) return new Set()
  const { data, error } = await client
    .from("solved_problems")
    .select("problem_id")
    .eq("user_id", userId)
    .in("problem_id", problemIds.slice(0, 80))
  if (error || !data) return new Set()
  return new Set(data.map((row) => String(row.problem_id)))
}

async function loadPassedStepIds(client: SupabaseClient, attemptId: string): Promise<Set<string>> {
  const { data, error } = await client
    .from("diagnostic_chapter_checks")
    .select("step_id")
    .eq("attempt_id", attemptId)
    .not("submitted_at", "is", null)

  if (error || !data) return new Set()
  return new Set(data.map((row) => String(row.step_id)))
}

export async function isLessonFinished(
  client: SupabaseClient,
  userId: string,
  lessonId: string | null,
): Promise<boolean> {
  if (!lessonId || !UUID_PATTERN.test(lessonId)) return true
  const progress = await loadLessonProgress(client, userId, [lessonId])
  return progress[lessonId]?.done === true
}

async function loadLessonProgress(
  client: SupabaseClient,
  userId: string,
  lessonIds: string[],
): Promise<Record<string, LessonProgressSnapshot>> {
  if (lessonIds.length === 0) return {}

  const [progressRows, aggregates] = await Promise.all([
    client
      .from("user_learning_path_lesson_progress")
      .select("lesson_id, completed_at")
      .eq("user_id", userId)
      .in("lesson_id", lessonIds),
    getLearningPathLessonItemAggregates(lessonIds, client),
  ])

  const doneIds = new Set(
    (progressRows.data ?? [])
      .filter((row) => row.completed_at)
      .map((row) => row.lesson_id as string),
  )
  const itemIds = Object.values(aggregates.itemIdsByLessonId).flat()
  const completedItemIds = new Set(
    itemIds.length > 0 ? await getCompletedLearningPathItemIdsForUser(client, userId, itemIds) : [],
  )

  const snapshots: Record<string, LessonProgressSnapshot> = {}
  for (const lessonId of lessonIds) {
    const ids = aggregates.itemIdsByLessonId[lessonId] ?? []
    const completed = ids.filter((itemId) => completedItemIds.has(itemId)).length
    const total = aggregates.counts[lessonId] ?? ids.length
    snapshots[lessonId] = {
      completed,
      total,
      done: doneIds.has(lessonId) || (total > 0 && completed >= total),
    }
  }
  return snapshots
}
