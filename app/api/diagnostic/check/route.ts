import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { createClient } from "@/lib/supabase/server"
import { getServiceRoleSupabase } from "@/lib/supabaseServiceRole"
import { getLatestSubmittedDiagnostic } from "@/lib/diagnostic/load"
import { upgradeLegacyDiagnosticStudyPlan } from "@/lib/diagnostic/study-plan"
import { isLessonFinished, loadDiagnosticRoadmap } from "@/lib/diagnostic/roadmap-load"
import {
  generateChapterCheckItems,
  parseStoredCheckItems,
  toPublicCheckItems,
} from "@/lib/diagnostic/generate-check"
import { logger } from "@/lib/logger"

const bodySchema = z.object({
  stepId: z.string().trim().min(1).max(300),
})

export const dynamic = "force-dynamic"
export const maxDuration = 60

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
      return NextResponse.json({ error: "Capitolul nu este valid." }, { status: 400 })
    }

    try {
      const adminForUpgrade = getServiceRoleSupabase()
      await upgradeLegacyDiagnosticStudyPlan(adminForUpgrade, user.id)
    } catch (error) {
      logger.error("[api/diagnostic/check] upgrade:", error)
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
      logger.error("[api/diagnostic/check] service role missing:", error)
      return NextResponse.json({ error: "Testul nu poate fi pregătit acum." }, { status: 500 })
    }

    const existing = await admin
      .from("diagnostic_chapter_checks")
      .select("items, score_correct, score_total, submitted_at")
      .eq("attempt_id", attempt.id)
      .eq("step_id", step.id)
      .maybeSingle()

    if (existing.error) {
      logger.error("[api/diagnostic/check] read:", existing.error)
      return NextResponse.json({ error: "Testul de capitol nu este disponibil încă." }, { status: 500 })
    }

    if (existing.data?.submitted_at) {
      return NextResponse.json({
        status: "passed",
        title: step.title,
        scoreCorrect: existing.data.score_correct,
        scoreTotal: existing.data.score_total,
      })
    }

    if (step.kind && step.kind !== "check") {
      return NextResponse.json({ error: "Acest pas nu este un test." }, { status: 404 })
    }

    const roadmap = step.kind === "check" ? await loadDiagnosticRoadmap(supabase, user.id) : null
    const checkNode = roadmap?.nodes.find((node) => node.stepId === step.id && node.kind === "check")
    const lessonPending = step.kind !== "check" && !(await isLessonFinished(supabase, user.id, step.lessonId))
    const sequencePending = step.kind === "check" && (!checkNode || checkNode.locked)
    if (lessonPending || sequencePending) {
      return NextResponse.json({
        status: "locked",
        title: step.title,
        message: step.kind === "check"
          ? "Parcurge capitolul, problemele și lecția din plan, apoi dă testul."
          : "Termină lecția capitolului, apoi dă testul.",
        lessonHref: checkNode?.href ?? step.lessonHref ?? step.routeHref,
      })
    }

    const stored = existing.data ? parseStoredCheckItems(existing.data.items) : null
    if (stored) {
      return NextResponse.json({
        status: "ready",
        title: step.title,
        description: "Patru întrebări din capitolul pe care tocmai l-ai parcurs.",
        items: toPublicCheckItems(stored),
      })
    }

    let items
    try {
      items = await generateChapterCheckItems({ title: step.title, lessonTitle: step.lessonTitle })
    } catch (error) {
      logger.error("[api/diagnostic/check] generate:", error)
      return NextResponse.json({ error: "Nu am putut genera testul. Încearcă din nou." }, { status: 502 })
    }

    const inserted = await admin.from("diagnostic_chapter_checks").insert({
      user_id: user.id,
      attempt_id: attempt.id,
      step_id: step.id,
      items,
    }).select("id")

    if (inserted.error) {
      const raced = await admin
        .from("diagnostic_chapter_checks")
        .select("items, submitted_at, score_correct, score_total")
        .eq("attempt_id", attempt.id)
        .eq("step_id", step.id)
        .maybeSingle()
      const racedItems = raced.data ? parseStoredCheckItems(raced.data.items) : null
      if (raced.data?.submitted_at) {
        return NextResponse.json({
          status: "passed",
          title: step.title,
          scoreCorrect: raced.data.score_correct,
          scoreTotal: raced.data.score_total,
        })
      }
      if (!racedItems) {
        logger.error("[api/diagnostic/check] insert:", inserted.error)
        return NextResponse.json({ error: "Nu am putut salva testul." }, { status: 500 })
      }
      return NextResponse.json({
        status: "ready",
        title: step.title,
        description: "Patru întrebări din capitolul pe care tocmai l-ai parcurs.",
        items: toPublicCheckItems(racedItems),
      })
    }

    return NextResponse.json({
      status: "ready",
      title: step.title,
      description: "Patru întrebări din capitolul pe care tocmai l-ai parcurs.",
      items: toPublicCheckItems(items),
    })
  } catch (error) {
    logger.error("[api/diagnostic/check]", error)
    return NextResponse.json({ error: "Nu am putut deschide testul." }, { status: 500 })
  }
}
