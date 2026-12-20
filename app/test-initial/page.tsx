import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { DiagnosticGoalPicker } from "@/components/diagnostic/diagnostic-goal-picker"
import { CheckoutSuccessSync } from "@/components/pricing/checkout-success-sync"
import { DiagnosticOffer } from "@/components/diagnostic/diagnostic-offer"
import { DiagnosticTestClient } from "@/components/diagnostic/diagnostic-test-client"
import { getDiagnosticDraft, getLatestSubmittedDiagnostic } from "@/lib/diagnostic/load"
import { assertPhysicsDiagnosticContent, getPhysicsDiagnosticTest, toPublicDiagnosticItems } from "@/lib/diagnostic/physics/tests"

assertPhysicsDiagnosticContent()
import { isPhysicsStudent, resolveDiagnosticTestKey } from "@/lib/diagnostic/resolve"
import { loginPath } from "@/lib/auth-next"
import { pageTitle } from "@/lib/metadata"
import { createClient } from "@/lib/supabase/server"
import type { SupabaseClient } from "@supabase/supabase-js"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: pageTitle("Test de început"),
  robots: { index: false, follow: false },
}

export default async function DiagnosticPage({
  searchParams,
}: {
  searchParams: Promise<{ start?: string }>
}) {
  const { start } = await searchParams
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect(loginPath("/test-initial"))

  const profile = await loadPhysicsDiagnosticProfile(supabase, user.id)

  if (!profile) redirect("/dashboard")
  if (!profile.onboarding_completed_at) redirect("/register?onboarding=oauth")
  if (!isPhysicsStudent({ subject: profile.preferred_materie, userType: profile.user_type })) {
    redirect("/dashboard")
  }

  const existing = await getLatestSubmittedDiagnostic(supabase, user.id)
  if (existing) redirect("/test-initial/rezultat")

  const testKey = resolveDiagnosticTestKey({
    subject: profile.preferred_materie,
    grade: profile.grade,
    learningGoal: profile.learning_goal,
  })

  if (start !== "1") {
    const test = testKey ? getPhysicsDiagnosticTest(testKey) : null
    const week = user.user_metadata?.physics_study_plan?.week
    const savedWeek = Array.isArray(week) && week.length === 7 &&
      week.every(task => typeof task === "string" && task.length <= 120) ? week : undefined
    return (
      <main className="min-h-[100dvh] bg-white">
        <CheckoutSuccessSync silent />
        <DiagnosticOffer
          week={savedWeek}
          count={test?.items.length}
          classYear={test?.classYear}
          description={test?.description}
        />
      </main>
    )
  }

  if (!testKey) {
    return (
      <main className="min-h-[100dvh] bg-[#f7f6f4]">
        <DiagnosticGoalPicker />
      </main>
    )
  }

  const test = getPhysicsDiagnosticTest(testKey)
  const draft = await getDiagnosticDraft(supabase, user.id)
  const restored = draft?.testKey === testKey ? draft : null
  const items = toPublicDiagnosticItems(test)

  return (
    <main className="min-h-[100dvh] bg-[#f7f6f4]">
      <DiagnosticTestClient
        title={test.title}
        description={test.description}
        items={items}
        initialAnswers={restored?.answers}
        initialIndex={restored ? Math.min(restored.resumeIndex, Math.max(0, items.length - 1)) : 0}
        persistProgress
      />
    </main>
  )
}

async function loadPhysicsDiagnosticProfile(supabase: SupabaseClient, userId: string) {
  const withGoal = await supabase
    .from("profiles")
    .select("preferred_materie, grade, learning_goal, user_type, onboarding_completed_at")
    .eq("user_id", userId)
    .maybeSingle()

  if (!withGoal.error) return withGoal.data

  const haystack = `${withGoal.error.code ?? ""} ${withGoal.error.message ?? ""}`.toLowerCase()
  if (!haystack.includes("learning_goal")) return null

  const fallback = await supabase
    .from("profiles")
    .select("preferred_materie, grade, user_type, onboarding_completed_at")
    .eq("user_id", userId)
    .maybeSingle()

  if (!fallback.data) return null
  return { ...fallback.data, learning_goal: null as string | null }
}
