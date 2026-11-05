import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { createClient } from "@/lib/supabase/server"
import { getServiceRoleSupabase } from "@/lib/supabaseServiceRole"
import { getLatestSubmittedDiagnostic } from "@/lib/diagnostic/load"
import { checkIsPassed, parseStoredCheckItems } from "@/lib/diagnostic/generate-check"
import { isDiagnosticValueCorrect } from "@/lib/diagnostic/grade"
import { logger } from "@/lib/logger"
import type { DiagnosticAnswers } from "@/lib/diagnostic/types"

const answerSchema = z.union([
  z.object({ type: z.literal("grila"), optionId: z.string().min(1) }),
  z.object({ type: z.literal("value"), value: z.number().finite() }),
])

const bodySchema = z.object({
  stepId: z.string().trim().min(1).max(300),
  answers: z.record(z.string(), answerSchema),
})

export const dynamic = "force-dynamic"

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

    const attempt = await getLatestSubmittedDiagnostic(supabase, user.id)
    const step = attempt?.studyPlan.find((entry) => entry.id === parsed.data.stepId)
    if (!attempt || !step) {
      return NextResponse.json({ error: "Capitolul nu face parte din planul tău." }, { status: 404 })
    }

    let admin
    try {
      admin = getServiceRoleSupabase()
    } catch (error) {
      logger.error("[api/diagnostic/check/submit] service role missing:", error)
      return NextResponse.json({ error: "Corectarea nu este disponibilă acum." }, { status: 500 })
    }

    const existing = await admin
      .from("diagnostic_chapter_checks")
      .select("id, items, submitted_at, score_correct, score_total")
      .eq("attempt_id", attempt.id)
      .eq("step_id", step.id)
      .maybeSingle()

    if (existing.error || !existing.data) {
      return NextResponse.json({ error: "Testul nu este generat încă." }, { status: 404 })
    }

    if (existing.data.submitted_at) {
      return NextResponse.json({
        passed: true,
        scoreCorrect: existing.data.score_correct,
        scoreTotal: existing.data.score_total,
      })
    }

    const items = parseStoredCheckItems(existing.data.items)
    if (!items) {
      return NextResponse.json({ error: "Testul salvat este invalid." }, { status: 500 })
    }

    const answers = parsed.data.answers as DiagnosticAnswers
    let correct = 0
    for (const item of items) {
      const answer = answers[item.id]
      if (!answer) continue
      if (item.answerType === "grila") {
        if (answer.type === "grila" && answer.optionId === item.correctOptionId) correct += 1
      } else if (
        answer.type === "value" &&
        typeof item.correctValue === "number" &&
        isDiagnosticValueCorrect(answer.value, item.correctValue)
      ) {
        correct += 1
      }
    }

    const passed = checkIsPassed(correct, items.length)
    const { error: updateError } = await admin
      .from("diagnostic_chapter_checks")
      .update({
        score_correct: correct,
        score_total: items.length,
        submitted_at: passed ? new Date().toISOString() : null,
      })
      .eq("id", existing.data.id)

    if (updateError) {
      logger.error("[api/diagnostic/check/submit] update:", updateError)
      return NextResponse.json({ error: "Nu am putut salva rezultatul." }, { status: 500 })
    }

    return NextResponse.json({
      passed,
      scoreCorrect: correct,
      scoreTotal: items.length,
      message: passed
        ? "Ai promovat testul capitolului."
        : `Ai ${correct} din ${items.length}. Ca să treci mai departe îți trebuie măcar jumătate.`,
    })
  } catch (error) {
    logger.error("[api/diagnostic/check/submit]", error)
    return NextResponse.json({ error: "Nu am putut corecta testul." }, { status: 500 })
  }
}
