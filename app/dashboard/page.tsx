import { StudentHome } from "./student-home"
import { TutoringCalendar, type CalendarParams } from "@/app/dashboard/tutoring-calendar"
import { redirect } from "next/navigation"
import { identity } from "@/app/comunitate/meditatii/data"
import { DashboardAuth } from "@/components/dashboard/dashboard-auth"
import { normalizeUserType } from "@/lib/user-types"

export default async function DashboardPage({ searchParams }: CalendarParams) {
  const calendar = await TutoringCalendar(searchParams, true)
  if (calendar) return calendar

  const { profile } = await identity("/dashboard")
  if (profile?.is_mentor === true) {
    redirect("/dashboard/mentor")
  }
  if (profile?.is_dev === true) {
    redirect("/dashboard/dev")
  }
  const userType = normalizeUserType(profile?.user_type)
  if (userType === "parinte") {
    redirect("/dashboard/parent")
  }
  if (userType === "profesor") {
    redirect("/dashboard/teacher")
  }

  const tutoring = await StudentHome(await searchParams)
  return tutoring ?? <DashboardAuth />
}
