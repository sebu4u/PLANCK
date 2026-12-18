"use client"

import { useMemo, useRef } from "react"

// React reconnects effects on Activity reveal. Only skip a completed read
// for the same inputs, never a request interrupted by leaving the tab.
export function useTabFreshness(key: string) {
  const last = useRef<{ key: string; at: number } | null>(null)
  return useMemo(() => ({
    fresh: () => last.current?.key === key && Date.now() - last.current.at < 120_000,
    complete: () => { last.current = { key, at: Date.now() } },
  }), [key])
}
