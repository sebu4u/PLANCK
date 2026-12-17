"use server"

import { isClassroomGradeLevel } from "@/lib/classrooms/constants"
import { createClient } from "@/lib/supabase/server"

export type TutoringRequestState = {
  status: "idle" | "error" | "success"
  message?: string
}

export async function submitPhysicsTutoringRequest(
  _previous: TutoringRequestState,
  form: FormData,
): Promise<TutoringRequestState> {
  const fullName = String(form.get("fullName") ?? "").trim().replace(/\s+/g, " ")
  const grade = form.get("grade")
  const phone = String(form.get("phone") ?? "").trim().replace(/[\s().-]/g, "").replace(/^00/, "+")

  if (fullName.length < 2 || fullName.length > 100 || !isClassroomGradeLevel(grade)) {
    return { status: "error", message: "Completează numele și alege clasa." }
  }
  if (!/^\+?\d{9,15}$/.test(phone)) {
    return { status: "error", message: "Introdu un număr de telefon valid." }
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { status: "error", message: "Sesiunea a expirat. Autentifică-te și încearcă din nou." }
  }

  const { error } = await supabase.from("physics_tutoring_requests").insert({
    full_name: fullName,
    grade,
    phone,
  })

  if (error?.code === "23505") {
    return { status: "success", message: "Ai deja o cerere de înscriere trimisă." }
  }
  if (error) {
    return { status: "error", message: "Cererea nu a putut fi trimisă. Încearcă din nou." }
  }

  return { status: "success", message: "Cererea a fost trimisă. Te vom contacta pentru detalii." }
}
