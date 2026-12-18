"use client"

import { createContext, useContext, useState, type ReactNode } from "react"
import type { DashboardPath } from "./student-current-path-card"

type Selection = { userId: string; path: DashboardPath } | null

function usePathState() {
  const [mobileSelection, setMobileSelection] = useState<Selection>(null)
  const [dashboardTitle, setDashboardTitle] = useState<{ userId: string; title: string } | null>(null)
  return { mobileSelection, setMobileSelection, dashboardTitle, setDashboardTitle }
}

const PathContext = createContext<ReturnType<typeof usePathState> | null>(null)

export function MobilePathProvider({ children }: { children: ReactNode }) {
  const state = usePathState()
  return <PathContext.Provider value={state}>{children}</PathContext.Provider>
}

export function useMobilePath() {
  const state = useContext(PathContext)
  if (!state) throw new Error("Missing MobilePathProvider")
  return state
}
