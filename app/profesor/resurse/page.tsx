import type { Metadata } from "next"
import { ResursePredareHub } from "@/components/profesor/resurse-predare-hub"
import { fetchExerseazaCountsBySubject } from "@/lib/exerseaza-counts"
import { resolveTeachingSubject } from "@/lib/profesor-resurse-config"
import { requireTeacherUser } from "@/lib/teacher/require-teacher"

import { pageTitle } from "@/lib/metadata"

export const metadata: Metadata = {
  title: pageTitle("Resurse de predare"),
  description: "Materiale pentru profesori: exerciții, grile, cursuri și trasee de învățare.",
}

export const dynamic = "force-dynamic"

export default async function ProfesorResursePage() {
  const { user, supabase } = await requireTeacherUser()
  const [{ data: profile }, counts] = await Promise.all([
    supabase.from("profiles").select("teaching_materie").eq("user_id", user.id).maybeSingle(),
    fetchExerseazaCountsBySubject(),
  ])
  const teachingMaterie = typeof profile?.teaching_materie === "string" ? profile.teaching_materie : null

  return <ResursePredareHub teachingSubject={resolveTeachingSubject(teachingMaterie)} counts={counts} />
}
