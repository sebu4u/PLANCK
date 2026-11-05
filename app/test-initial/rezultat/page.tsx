import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { DiagnosticResult } from "@/components/diagnostic/diagnostic-result"
import { getLatestSubmittedDiagnostic } from "@/lib/diagnostic/load"
import { isPhysicsStudent } from "@/lib/diagnostic/resolve"
import { loginPath } from "@/lib/auth-next"
import { pageTitle } from "@/lib/metadata"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: pageTitle("Planul tău de studiu"),
  robots: { index: false, follow: false },
}

export default async function DiagnosticResultPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect(loginPath("/test-initial/rezultat"))

  const { data: profile } = await supabase
    .from("profiles")
    .select("preferred_materie, user_type, onboarding_completed_at")
    .eq("user_id", user.id)
    .maybeSingle()

  if (!profile?.onboarding_completed_at) redirect("/register?onboarding=oauth")
  if (!isPhysicsStudent({ subject: profile.preferred_materie, userType: profile.user_type })) {
    redirect("/dashboard")
  }

  const attempt = await getLatestSubmittedDiagnostic(supabase, user.id)
  if (!attempt) redirect("/test-initial")

  return (
    <main className="min-h-[100dvh] bg-[#f7f6f4]">
      <DiagnosticResult attempt={attempt} />
    </main>
  )
}
