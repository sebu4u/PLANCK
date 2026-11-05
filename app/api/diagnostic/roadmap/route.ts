import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { getServiceRoleSupabase } from "@/lib/supabaseServiceRole"
import { upgradeLegacyDiagnosticStudyPlan } from "@/lib/diagnostic/study-plan"
import { loadDiagnosticRoadmap } from "@/lib/diagnostic/roadmap-load"
import { logger } from "@/lib/logger"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: "Necesită autentificare." }, { status: 401 })
    }

    try {
      const admin = getServiceRoleSupabase()
      await upgradeLegacyDiagnosticStudyPlan(admin, user.id)
    } catch (error) {
      logger.error("[api/diagnostic/roadmap] upgrade:", error)
    }

    const roadmap = await loadDiagnosticRoadmap(supabase, user.id)
    if (!roadmap) return NextResponse.json({ roadmap: null })
    return NextResponse.json({ roadmap })
  } catch (error) {
    logger.error("[api/diagnostic/roadmap]", error)
    return NextResponse.json({ error: "Nu am putut încărca planul." }, { status: 500 })
  }
}
