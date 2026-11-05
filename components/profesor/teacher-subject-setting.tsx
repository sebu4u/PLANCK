"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/components/auth-provider"
import { supabase } from "@/lib/supabaseClient"
import { useToast } from "@/hooks/use-toast"
import { isPracticeSubjectId } from "@/lib/practice-subject"
import { cn } from "@/lib/utils"

const TEACHING_SUBJECTS = [
  { id: "fizica", label: "Fizică" },
  { id: "matematica", label: "Matematică" },
  { id: "informatica", label: "Informatică" },
  { id: "biologie", label: "Biologie" },
] as const

type TeachingSubjectId = (typeof TEACHING_SUBJECTS)[number]["id"]

function isTeachingSubjectId(value: string | null | undefined): value is TeachingSubjectId {
  return TEACHING_SUBJECTS.some((subject) => subject.id === value)
}

export function TeacherSubjectSetting() {
  const { user, userType, teachingMaterie, refreshProfile } = useAuth()
  const { toast } = useToast()
  const [value, setValue] = useState<TeachingSubjectId | null>(
    isTeachingSubjectId(teachingMaterie) ? teachingMaterie : null,
  )
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setValue(isTeachingSubjectId(teachingMaterie) ? teachingMaterie : null)
  }, [teachingMaterie])

  if (userType !== "profesor" || !user) return null

  const save = async (next: TeachingSubjectId) => {
    if (next === value || saving) return
    setValue(next)
    setSaving(true)
    const { error } = await supabase
      .from("profiles")
      .update({
        teaching_materie: next,
        ...(isPracticeSubjectId(next) ? { preferred_materie: next } : {}),
      })
      .eq("user_id", user.id)

    if (error) {
      setValue(isTeachingSubjectId(teachingMaterie) ? teachingMaterie : null)
      toast({ title: "Nu am putut salva materia", description: "Încearcă din nou." })
    } else {
      await refreshProfile()
      toast({ title: "Materia predată a fost actualizată" })
    }
    setSaving(false)
  }

  return (
    <div className="w-full rounded-2xl border border-[#e5e5e5] bg-[#fafafa] p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#7f7f7f]">Materia predată</p>
      <p className="mt-1 text-sm text-[#5f6368]">Filtrele de resurse pornesc din materia aleasă aici.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {TEACHING_SUBJECTS.map((subject) => {
          const selected = value === subject.id
          return (
            <button
              key={subject.id}
              type="button"
              disabled={saving}
              onClick={() => void save(subject.id)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-sm font-medium",
                selected
                  ? "border-[#111827] bg-[#111827] text-white"
                  : "border-[#e5e5e5] bg-white text-[#191919] hover:bg-[#f3f4f6]",
              )}
            >
              {subject.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
