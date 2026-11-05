import type { SupabaseClient } from "@supabase/supabase-js"
import { isDiagnosticTestKey, parseDiagnosticAttempt } from "@/lib/diagnostic/attempt"
import type { DiagnosticAnswers, DiagnosticAttemptRecord, DiagnosticTestKey } from "@/lib/diagnostic/types"

const ATTEMPT_COLUMNS =
  "id, test_key, grade, score_correct, score_total, chapter_results, study_plan, submitted_at"

export async function getLatestSubmittedDiagnostic(
  client: SupabaseClient,
  userId: string,
): Promise<DiagnosticAttemptRecord | null> {
  const { data, error } = await client
    .from("diagnostic_attempts")
    .select(ATTEMPT_COLUMNS)
    .eq("user_id", userId)
    .not("submitted_at", "is", null)
    .order("submitted_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error || !data) return null
  return parseDiagnosticAttempt(data)
}

export interface DiagnosticDraft {
  testKey: DiagnosticTestKey
  answers: DiagnosticAnswers
  resumeIndex: number
}

export async function getDiagnosticDraft(
  client: SupabaseClient,
  userId: string,
): Promise<DiagnosticDraft | null> {
  const { data, error } = await client
    .from("diagnostic_attempts")
    .select("test_key, answers, resume_index")
    .eq("user_id", userId)
    .is("submitted_at", null)
    .maybeSingle()

  if (error || !data || !isDiagnosticTestKey(data.test_key)) return null
  const answers = data.answers && typeof data.answers === "object" && !Array.isArray(data.answers)
    ? (data.answers as DiagnosticAnswers)
    : {}
  const resumeIndex = typeof data.resume_index === "number" && data.resume_index >= 0 ? data.resume_index : 0
  return { testKey: data.test_key, answers, resumeIndex }
}
