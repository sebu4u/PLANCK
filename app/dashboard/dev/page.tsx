import { TutoringCalendar, type CalendarParams } from "@/app/dashboard/tutoring-calendar"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { DevDashboard } from "@/components/dashboard/dev-dashboard"

export default async function DevDashboardPage({ searchParams }: CalendarParams) {
  const calendar = await TutoringCalendar(searchParams, true)
  if (calendar) return calendar

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/")
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_dev, is_admin, is_mentor")
    .eq("user_id", user.id)
    .maybeSingle()

  if (profile?.is_mentor === true) {
    redirect("/dashboard/mentor")
  }

  if (profile?.is_dev !== true && profile?.is_admin !== true) {
    redirect("/dashboard")
  }

  return <DevDashboard />
}
