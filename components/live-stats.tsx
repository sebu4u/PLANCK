"use client"

import { useEffect, useState } from "react"
import {
  getNextPlaceholderOnlineUsers,
  getPlaceholderOnlineUsers,
  getPlaceholderProblemsSolved,
  PLACEHOLDER_ONLINE_USERS,
  PLACEHOLDER_PROBLEMS_SOLVED,
} from "@/lib/homepage-live-stats-placeholder"

type LiveStatsProps = {
  placeholder?: boolean
  variant?: "dark" | "light"
  centerOnMobile?: boolean
  compactOnMobile?: boolean
  /** Skip scroll-triggered fade; show immediately (e.g. onboarding). */
  instant?: boolean
}

function formatCount(value: number | null) {
  return value?.toLocaleString("ro-RO") ?? "—"
}

export function LiveStats({ variant = "dark", centerOnMobile = false, compactOnMobile = false, instant = false, placeholder = false }: LiveStatsProps) {
  const isLight = variant === "light"
  const labelClassName = `${isLight ? "text-gray-600" : "text-gray-300"} font-medium ${compactOnMobile ? "text-[11px] leading-4 md:text-sm" : "text-xs sm:text-sm"}`
  const valueClassName = isLight ? "text-gray-900" : "text-white"
  const [activeUsers, setActiveUsers] = useState<number | null>(placeholder ? PLACEHOLDER_ONLINE_USERS : null)
  const [problemsSolved, setProblemsSolved] = useState<number | null>(placeholder ? PLACEHOLDER_PROBLEMS_SOLVED : null)

  useEffect(() => {
    if (placeholder) {
      setActiveUsers(getPlaceholderOnlineUsers())
      setProblemsSolved(getPlaceholderProblemsSolved())
      const online = window.setInterval(() => {
        if (!document.hidden) setActiveUsers(current => getNextPlaceholderOnlineUsers(current ?? PLACEHOLDER_ONLINE_USERS))
      }, 8_000)
      const solved = window.setInterval(() => {
        if (!document.hidden) setProblemsSolved(getPlaceholderProblemsSolved())
      }, 60_000)
      return () => {
        window.clearInterval(online)
        window.clearInterval(solved)
      }
    }
    const controller = new AbortController()
    async function update() {
      if (document.hidden) return
      try {
        const response = await fetch("/api/platform/live-stats", { signal: controller.signal })
        if (!response.ok) return
        const data = await response.json()
        setActiveUsers(data.activeUsers ?? null)
        setProblemsSolved(data.problemsSolved ?? null)
      } catch { /* Leave unavailable counters blank until the next refresh. */ }
    }
    void update()
    const interval = setInterval(update, 60_000)
    return () => {
      controller.abort()
      clearInterval(interval)
    }
  }, [placeholder])

  return (
    <div
      title={placeholder ? "Statistici demonstrative" : undefined}
      className={`flex flex-wrap items-center gap-x-4 gap-y-2 ${compactOnMobile ? "max-md:gap-x-3 max-md:gap-y-1" : ""} ${
        instant ? "mb-0" : "scroll-animate-fade-up mb-6"
      } ${centerOnMobile ? "justify-center lg:justify-start" : "justify-start"}`}
    >
      <div title={placeholder ? undefined : "Elevi cu activitate înregistrată în ultimele 5 minute"} className="flex items-center gap-2">
        <span className="relative flex h-2 w-2 shrink-0" aria-hidden>
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
        </span>
        <span className={labelClassName}>
          <span className={`${valueClassName} font-semibold`}>
            {formatCount(activeUsers)}
          </span>{" "}
          {activeUsers === 1 ? "elev online" : "elevi online"}{!placeholder && " · 5 min"}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <span className={labelClassName}>
          <span className={`${valueClassName} font-semibold`}>
            {formatCount(problemsSolved)}
          </span>{" "}
          {problemsSolved === 1 ? "problemă rezolvată" : "probleme rezolvate"}
        </span>
      </div>
    </div>
  )
}
