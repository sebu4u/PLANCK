"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/components/auth-provider"
import { useDashboardCurrentGrade } from "@/hooks/use-dashboard-current-grade"
import { supabase } from "@/lib/supabaseClient"
import { buildStudentDashboardGradeSeries, formatGrade } from "@/lib/parent/grade-estimate"
import type { DiagnosticRoadmap } from "@/lib/diagnostic/roadmap"
import { practiceSubjectFromProfile } from "@/lib/practice-subject"
import { StudyPanel } from "../desktop-study-dashboard"
import { MobileStatSheet } from "@/components/ui/mobile-stat-sheet"
import { StudentGradeGoalCard } from "./student-grade-goal-card"
import type { DashboardPath } from "./student-current-path-card"
import { StudentLeaderboardCard } from "./student-leaderboard-card"

interface FreeMobileDashboardProps {
  path: DashboardPath | null
  rank: string
  problemsSolvedTotal: number
  hideDiagnosticStart?: boolean
  studyRoadmap?: DiagnosticRoadmap | null
}

export function FreeMobileDashboard({
  path, rank, problemsSolvedTotal, hideDiagnosticStart = false, studyRoadmap = null,
}: FreeMobileDashboardProps) {
  const { user, profile, userElo } = useAuth()
  const [targetGrade, setTargetGrade] = useState<number | null>(null)
  const elo = userElo ?? 500
  const grade = useDashboardCurrentGrade(elo)

  useEffect(() => {
    if (!user?.id) return
    let cancelled = false
    void supabase.from("profiles").select("onboarding_target_grade").eq("user_id", user.id)
      .maybeSingle().then(({ data }) => {
        if (!cancelled) setTargetGrade(typeof data?.onboarding_target_grade === "number" ? data.onboarding_target_grade : null)
      })
    return () => { cancelled = true }
  }, [user?.id])

  const series = buildStudentDashboardGradeSeries(grade, targetGrade ?? (grade < 9.5 ? 9.5 : 10))
    .filter(point => point.isToday || point.isFuture)
  const points = series.map(({ grade: value }, i) =>
    `${2 + 60 * i / Math.max(1, series.length - 1)},${29 - (value - 4) * 4.3}`,
  ).join(" ")

  return (
    <div className="mobile-bottom-nav-pad bg-[#f5f5ff]">
      <MobileStatSheet label="Progresul tău" showTitle trigger={
        <button type="button"
          className="mx-4 mb-3 flex w-[calc(100%-2rem)] items-center gap-2 rounded-[18px] bg-gradient-to-r from-[#ebe4ff] to-[#def2ff] px-3 py-2.5 text-left">
          <span className="mr-auto text-[13px] font-medium text-[#38354b]">
            <span className="block text-xs text-[#706e84]">
              <b className="mr-1 text-[24px] leading-7 text-[#6239d7]">{formatGrade(grade).replace(".", ",")}</b>/10
            </span>
            Notă estimată
          </span>
          <span className="rounded-md bg-white/70 px-2 py-1 text-xs font-bold text-[#5233b5]">
            {targetGrade != null ? `Țintă ${formatGrade(targetGrade).replace(".", ",")}` : "Vezi evoluția"}
          </span>
          <svg className="w-[16%]" viewBox="0 0 64 32" aria-hidden="true">
            <polyline points={points} fill="none" stroke="#7050ed" strokeWidth="2.8" strokeLinecap="round" strokeDasharray="5 5" />
          </svg>
        </button>
      }>
        <StudentGradeGoalCard currentGrade={grade} targetGrade={targetGrade} />
        <p className="my-4 text-sm font-bold">Probleme rezolvate · {problemsSolvedTotal}</p>
        <StudentLeaderboardCard studentName={profile?.nickname || profile?.name || "Tu"} elo={elo} rank={rank} />
      </MobileStatSheet>
      <StudyPanel mobile key={studyRoadmap?.current?.href ?? path?.snapshot.currentLessonId}
        plan={studyRoadmap} path={path} userId={user?.id ?? ""} profileGrade={profile?.grade}
        subject={practiceSubjectFromProfile(profile)} hideDiagnostic={hideDiagnosticStart} />
    </div>
  )
}
