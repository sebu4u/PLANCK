import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { logger } from "@/lib/logger"
import { createClient } from "@/lib/supabase/server"
import { getServiceRoleSupabase } from "@/lib/supabaseServiceRole"
import { getPhysicsDiagnosticTest } from "@/lib/diagnostic/physics/tests"
import { resolveDiagnosticTestKey } from "@/lib/diagnostic/resolve"
import type { DiagnosticAnswers } from "@/lib/diagnostic/types"

const answerSchema = z.union([
  z.object({ type: z.literal("grila"), optionId: z.string().min(1) }),
  z.object({ type: z.literal("value"), value: z.number().finite() }),
])

const bodySchema = z.object({
  answers: z.record(z.string(), answerSchema),
  index: z.number().int().min(0),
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
      return NextResponse.json({ error: "Progresul nu a putut fi citit." }, { status: 400 })
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("preferred_materie, grade, learning_goal, user_type")
      .eq("user_id", user.id)
      .maybeSingle()

    if (profileError || !profile) {
      logger.error("[api/diagnostic/progress] profile:", profileError)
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

    const test = getPhysicsDiagnosticTest(testKey)
    const allowed = new Set(test.items.map((item) => item.id))
    const answers: DiagnosticAnswers = {}
    for (const [id, answer] of Object.entries(parsed.data.answers)) {
      if (allowed.has(id)) answers[id] = answer
    }
    const index = Math.min(parsed.data.index, Math.max(0, test.items.length - 1))

    let admin
    try {
      admin = getServiceRoleSupabase()
    } catch (error) {
      logger.error("[api/diagnostic/progress] service role missing:", error)
      return NextResponse.json({ error: "Salvarea nu este disponibilă acum." }, { status: 500 })
    }

    const { data: draft, error: draftError } = await admin
      .from("diagnostic_attempts")
      .select("id")
      .eq("user_id", user.id)
      .is("submitted_at", null)
      .maybeSingle()

    if (draftError) {
      logger.error("[api/diagnostic/progress] read:", draftError)
      return NextResponse.json({ error: "Nu am putut salva progresul." }, { status: 500 })
    }

    const payload = {
      test_key: testKey,
      answers,
      resume_index: index,
      item_count: test.items.length,
    }

    const write = draft
      ? await admin.from("diagnostic_attempts").update(payload).eq("id", draft.id)
      : await admin.from("diagnostic_attempts").insert({ user_id: user.id, ...payload })

    if (write.error) {
      logger.error("[api/diagnostic/progress] write:", write.error)
      return NextResponse.json({ error: "Nu am putut salva progresul." }, { status: 500 })
    }

    return NextResponse.json({
      answered: Object.keys(answers).length,
      total: test.items.length,
    })
  } catch (error) {
    logger.error("[api/diagnostic/progress] unexpected:", error)
    return NextResponse.json({ error: "Nu am putut salva progresul." }, { status: 500 })
  }
}
