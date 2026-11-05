import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { logger } from "@/lib/logger"
import { createClient } from "@/lib/supabase/server"
import { getServiceRoleSupabase } from "@/lib/supabaseServiceRole"
import { seedStartingEloFromGrade } from "@/lib/student-onboarding-complete"
import { getPhysicsDiagnosticTest } from "@/lib/diagnostic/physics/tests"
import { resolveDiagnosticTestKey } from "@/lib/diagnostic/resolve"
import { scoreDiagnostic } from "@/lib/diagnostic/score"
import { buildDiagnosticStudyPlan } from "@/lib/diagnostic/study-plan"
import { getLatestSubmittedDiagnostic } from "@/lib/diagnostic/load"
import type { DiagnosticAnswers } from "@/lib/diagnostic/types"

const answerSchema = z.union([
  z.object({ type: z.literal("grila"), optionId: z.string().min(1) }),
  z.object({ type: z.literal("value"), value: z.number().finite() }),
])

const bodySchema = z.object({
  answers: z.record(z.string(), answerSchema),
})

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: "Necesită autentificare." }, { status: 401 })
    }

    const parsed = bodySchema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json({ error: "Răspunsurile nu sunt complete." }, { status: 400 })
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("preferred_materie, grade, learning_goal, user_type")
      .eq("user_id", user.id)
      .maybeSingle()

    if (profileError || !profile) {
      logger.error("[api/diagnostic/submit] profile:", profileError)
      return NextResponse.json({ error: "Nu am putut citi profilul." }, { status: 500 })
    }

    if (profile.user_type && profile.user_type !== "elev") {
      return NextResponse.json({ error: "Testul este pentru elevi." }, { status: 403 })
    }

    const testKey = resolveDiagnosticTestKey({
      subject: profile.preferred_materie,
      grade: profile.grade,
      learningGoal: profile.learning_goal,
    })
    if (!testKey) {
      return NextResponse.json({ error: "Testul de fizică nu este disponibil pentru acest cont." }, { status: 400 })
    }

    const existing = await getLatestSubmittedDiagnostic(supabase, user.id)
    if (existing) {
      return NextResponse.json({ attemptId: existing.id, alreadySubmitted: true })
    }

    const test = getPhysicsDiagnosticTest(testKey)
    const answers = parsed.data.answers as DiagnosticAnswers
    const score = scoreDiagnostic(test, answers)

    let admin
    try {
      admin = getServiceRoleSupabase()
    } catch (error) {
      logger.error("[api/diagnostic/submit] service role missing:", error)
      return NextResponse.json({ error: "Corectarea nu este disponibilă acum." }, { status: 500 })
    }

    const studyPlan = await buildDiagnosticStudyPlan(admin, score.weakChapters, test.classYear)

    const submittedPayload = {
      test_key: testKey,
      answers,
      score_correct: score.correct,
      score_total: score.total,
      grade: score.grade,
      chapter_results: score.chapterResults,
      study_plan: studyPlan,
      item_count: test.items.length,
      submitted_at: new Date().toISOString(),
    }

    const { data: draft } = await admin
      .from("diagnostic_attempts")
      .select("id")
      .eq("user_id", user.id)
      .is("submitted_at", null)
      .maybeSingle()

    const { data: inserted, error: insertError } = draft
      ? await admin.from("diagnostic_attempts").update(submittedPayload).eq("id", draft.id).select("id").single()
      : await admin
          .from("diagnostic_attempts")
          .insert({ user_id: user.id, ...submittedPayload })
          .select("id")
          .single()

    if (insertError || !inserted) {
      const raced = await getLatestSubmittedDiagnostic(admin, user.id)
      if (raced) {
        return NextResponse.json({ attemptId: raced.id, alreadySubmitted: true })
      }
      logger.error("[api/diagnostic/submit] insert:", insertError)
      return NextResponse.json({ error: "Nu am putut salva rezultatul." }, { status: 500 })
    }

    const { error: gradeError } = await admin
      .from("profiles")
      .update({ onboarding_self_grade: score.grade })
      .eq("user_id", user.id)

    if (gradeError) {
      logger.error("[api/diagnostic/submit] grade update:", gradeError)
    }

    const { error: eloError } = await seedStartingEloFromGrade(admin, user.id, score.grade)
    if (eloError) {
      logger.error("[api/diagnostic/submit] elo seed:", eloError)
    }

    return NextResponse.json({
      attemptId: inserted.id,
      grade: score.grade,
      scoreCorrect: score.correct,
      scoreTotal: score.total,
    })
  } catch (error) {
    logger.error("[api/diagnostic/submit] unexpected:", error)
    return NextResponse.json({ error: "Nu am putut corecta testul." }, { status: 500 })
  }
}
