"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/components/auth-provider"
import { supabase } from "@/lib/supabaseClient"
import { readNumericGrade, resolveDashboardCurrentGrade } from "@/lib/diagnostic/grade"
import { estimateGradeFromElo } from "@/lib/parent/grade-estimate"

export function useDashboardCurrentGrade(elo: number | null): number {
  const { user } = useAuth()
  const fallback = estimateGradeFromElo(elo ?? 500)
  const [grade, setGrade] = useState(fallback)

  useEffect(() => {
    if (!user?.id) {
      setGrade(estimateGradeFromElo(elo ?? 500))
      return
    }

    let cancelled = false
    void Promise.all([
      supabase
        .from("user_stats")
        .select("problems_solved_total")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("diagnostic_attempts")
        .select("grade")
        .eq("user_id", user.id)
        .not("submitted_at", "is", null)
        .order("submitted_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]).then(([statsResult, diagnosticResult]) => {
      if (cancelled) return
      const solved = statsResult.data?.problems_solved_total
      const problemsSolvedTotal = typeof solved === "number" ? solved : 0
      setGrade(
        resolveDashboardCurrentGrade({
          elo,
          problemsSolvedTotal,
          diagnosticGrade: diagnosticResult.error ? null : readNumericGrade(diagnosticResult.data?.grade),
        }),
      )
    })

    return () => {
      cancelled = true
    }
  }, [elo, user?.id])

  return grade
}
