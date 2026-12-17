"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/components/auth-provider"
import { StudentGradeGoalCard } from "@/components/dashboard/free-mobile/student-grade-goal-card"
import { useDashboardCurrentGrade } from "@/hooks/use-dashboard-current-grade"
import { supabase } from "@/lib/supabaseClient"

export function DashboardGradeChart({
  className,
  fill = false,
  compact = true,
}: {
  className?: string
  fill?: boolean
  compact?: boolean
}) {
  const { user, userElo } = useAuth()
  const [targetGrade, setTargetGrade] = useState<number | null>(null)

  useEffect(() => {
    if (!user?.id) {
      setTargetGrade(null)
      return
    }

    let cancelled = false

    void supabase
      .from("profiles")
      .select("onboarding_target_grade")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled) return
        setTargetGrade(
          typeof data?.onboarding_target_grade === "number" ? data.onboarding_target_grade : null,
        )
      })

    return () => {
      cancelled = true
    }
  }, [user?.id])

  const currentGrade = useDashboardCurrentGrade(userElo)

  if (!user) return null

  return (
    <StudentGradeGoalCard
      compact={compact}
      fill={fill}
      className={className}
      currentGrade={currentGrade}
      targetGrade={targetGrade}
    />
  )
}
