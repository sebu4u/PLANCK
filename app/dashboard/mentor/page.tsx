import { TutoringCalendar, type CalendarParams } from "@/app/dashboard/tutoring-calendar"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { MentorDashboard } from "@/components/mentor/mentor-dashboard"

export default async function MentorDashboardPage({ searchParams }: CalendarParams) {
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
    .select("is_mentor")
    .eq("user_id", user.id)
    .maybeSingle()

  if (profile?.is_mentor !== true) {
    redirect("/dashboard")
  }

  return <MentorDashboard />
}
