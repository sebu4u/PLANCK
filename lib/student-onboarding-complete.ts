import type { SupabaseClient } from "@supabase/supabase-js"
import { initialEloFromSelfGrade } from "@/lib/parent/grade-estimate"
import type { OnboardingSubjectId } from "@/lib/onboarding"
import type { LearningGoal } from "@/lib/diagnostic/types"
import type { StudentDailyTimeOption } from "@/lib/student-onboarding-plan"

const DEFAULT_ELO_CEILING = 600

export type FinalizeStudentOnboardingParams = {
  userId: string
  name: string
  subject: OnboardingSubjectId | null
  schoolGrade: string | null
  selfGrade: number | null
  targetGrade: number | null
  dailyTime: StudentDailyTimeOption | null
  learningGoal: LearningGoal | null
}

export async function seedStartingEloFromGrade(
  supabase: SupabaseClient,
  userId: string,
  grade: number,
): Promise<{ error: Error | null }> {
  const { data: stats } = await supabase
    .from("user_stats")
    .select("elo, problems_solved_total")
    .eq("user_id", userId)
    .maybeSingle()

  const solvedTotal =
    typeof stats?.problems_solved_total === "number" ? stats.problems_solved_total : 0
  const currentElo = typeof stats?.elo === "number" ? stats.elo : 0
  if (!(solvedTotal === 0 && currentElo < DEFAULT_ELO_CEILING)) {
    return { error: null }
  }

  const { error } = await supabase.from("user_stats").upsert(
    {
      user_id: userId,
      elo: initialEloFromSelfGrade(grade),
    },
    { onConflict: "user_id" },
  )

  return { error: error ?? null }
}

async function updateStudentProfile(
  supabase: SupabaseClient,
  userId: string,
  payload: Record<string, unknown>,
) {
  const first = await supabase.from("profiles").update(payload).eq("user_id", userId)
  if (!first.error || !("learning_goal" in payload) || !isMissingLearningGoalColumn(first.error)) {
    return first
  }

  const withoutGoal = { ...payload }
  delete withoutGoal.learning_goal
  console.warn("[finalizeStudentOnboarding] learning_goal column missing; saved profile without it")
  return supabase.from("profiles").update(withoutGoal).eq("user_id", userId)
}

function isMissingLearningGoalColumn(error: { code?: string; message?: string }): boolean {
  const haystack = `${error.code ?? ""} ${error.message ?? ""}`.toLowerCase()
  return haystack.includes("learning_goal")
}

export async function finalizeStudentOnboarding(
  supabase: SupabaseClient,
  params: FinalizeStudentOnboardingParams,
): Promise<{ error: Error | null }> {
  const payload: Record<string, unknown> = {
    name: params.name,
    onboarding_completed_at: new Date().toISOString(),
  }

  if (params.schoolGrade) payload.grade = params.schoolGrade
  if (params.subject) payload.preferred_materie = params.subject
  if (params.selfGrade != null) payload.onboarding_self_grade = params.selfGrade
  if (params.targetGrade != null) payload.onboarding_target_grade = params.targetGrade
  if (params.dailyTime) payload.onboarding_daily_minutes = params.dailyTime
  if (params.learningGoal) payload.learning_goal = params.learningGoal

  const { error: profileError } = await updateStudentProfile(supabase, params.userId, payload)

  if (profileError) {
    console.error("[finalizeStudentOnboarding] profiles update failed:", profileError)
    return { error: profileError }
  }

  if (params.selfGrade != null) {
    const { error: statsError } = await seedStartingEloFromGrade(supabase, params.userId, params.selfGrade)
    if (statsError) {
      console.error("[finalizeStudentOnboarding] user_stats upsert failed:", statsError)
      return { error: statsError }
    }
  }

  if (params.targetGrade != null) {
    const { error: targetError } = await supabase
      .from("parent_child_relationships")
      .update({ target_grade: params.targetGrade })
      .eq("child_id", params.userId)
      .eq("status", "active")

    if (targetError) {
      console.error("[finalizeStudentOnboarding] parent_child_relationships update failed:", targetError)
      return { error: targetError }
    }
  }

  return { error: null }
}
