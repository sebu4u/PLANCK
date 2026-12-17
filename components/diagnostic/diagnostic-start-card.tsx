"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useAuth } from "@/components/auth-provider"
import { supabase } from "@/lib/supabaseClient"
import { cn } from "@/lib/utils"

interface DiagnosticStartCardProps {
  /** `inline` sits in the mobile dashboard scroll. `dock` is the desktop corner card. */
  variant?: "inline" | "dock" | "panel"
  hidden?: boolean
}

export function DiagnosticStartCard({ variant = "dock", hidden = false }: DiagnosticStartCardProps) {
  const { user, profile, isStudent, loading } = useAuth()
  const [visible, setVisible] = useState(false)
  const [progress, setProgress] = useState<{ answered: number; total: number } | null>(null)

  useEffect(() => {
    if (loading || !user?.id || !isStudent || profile?.preferred_materie !== "fizica") {
      setVisible(false)
      return
    }

    let cancelled = false
    void supabase
      .from("diagnostic_attempts")
      .select("submitted_at, answers, item_count")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5)
      .then(({ data, error }) => {
        if (cancelled) return
        if (error || !data) {
          setVisible(false)
          setProgress(null)
          return
        }
        const submitted = data.some((row) => row.submitted_at)
        if (submitted) {
          setVisible(false)
          setProgress(null)
          return
        }
        const draft = data.find((row) => !row.submitted_at)
        const answers = draft?.answers
        const answered =
          answers && typeof answers === "object" && !Array.isArray(answers) ? Object.keys(answers).length : 0
        const total = typeof draft?.item_count === "number" ? draft.item_count : 0
        setProgress(draft && total > 0 ? { answered, total } : null)
        setVisible(true)
      })

    return () => {
      cancelled = true
    }
  }, [isStudent, loading, profile?.preferred_materie, user?.id])

  if (hidden || !visible) return null

  const compact = variant !== "dock"
  const percent =
    progress && progress.total > 0
      ? Math.min(100, Math.round((progress.answered / progress.total) * 100))
      : 0
  const fill = percent === 0 ? 8 : percent
  const href = progress ? "/test-initial?start=1" : "/test-initial"
  const actionLabel = progress ? "Continuă" : "Începe"

  const progressBar = (
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-2">
        <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-[#eceae6]">
          <div className="h-full rounded-full bg-[#16a34a]" style={{ width: `${fill}%` }} />
        </div>
        <span className="shrink-0 text-xs font-semibold tabular-nums text-[#111111]">{percent}%</span>
      </div>
    </div>
  )

  return (
    <div
      className={cn(
        variant === "panel" ? "w-full" : compact
          ? "md:hidden"
          : "fixed bottom-6 right-6 z-[300] hidden w-[22rem] md:block",
      )}
    >
      <div
        className={cn(
          "border border-[#eceae6] bg-white",
          compact
            ? "rounded-2xl px-3.5 py-3 shadow-[0_6px_20px_rgba(17,17,17,0.08)]"
            : "rounded-3xl p-4 shadow-[0_12px_40px_rgba(17,17,17,0.12)]",
        )}
      >
        <p className={cn("font-bold text-[#111111]", compact ? "text-[13px] leading-tight" : "text-sm")}>
          Testul de început la fizică
        </p>
        <p className={cn("text-[#6b7280]", compact ? "mt-1 text-xs leading-snug" : "mt-1 text-sm")}>
          Află nota de pornire și primești un plan pe capitolele la care mai ai de lucrat.
        </p>
        {compact ? (
          <div className="mt-3 flex items-center gap-3">
            {progressBar}
            <Link
              href={href}
              className="inline-flex shrink-0 rounded-full bg-[#2a2a2a] px-3.5 py-2 text-xs font-semibold text-white"
            >
              {actionLabel}
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-3">{progressBar}</div>
            <Link
              href={href}
              className="mt-3 inline-flex rounded-full bg-[#2a2a2a] px-4 py-2 text-sm font-semibold text-white"
            >
              {progress ? "Continuă testul" : "Începe testul"}
            </Link>
          </>
        )}
      </div>
    </div>
  )
}
