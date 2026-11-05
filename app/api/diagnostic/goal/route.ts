import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { logger } from "@/lib/logger"
import { createClient } from "@/lib/supabase/server"

const bodySchema = z.object({
  learningGoal: z.enum(["clasa", "bac"]),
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
      return NextResponse.json({ error: "Alege clasa sau bacul." }, { status: 400 })
    }

    const { error } = await supabase
      .from("profiles")
      .update({ learning_goal: parsed.data.learningGoal })
      .eq("user_id", user.id)

    if (error) {
      logger.error("[api/diagnostic/goal] update failed:", error)
      return NextResponse.json({ error: "Nu am putut salva ținta." }, { status: 500 })
    }

    return NextResponse.json({ learningGoal: parsed.data.learningGoal })
  } catch (error) {
    logger.error("[api/diagnostic/goal] unexpected:", error)
    return NextResponse.json({ error: "Nu am putut salva ținta." }, { status: 500 })
  }
}
