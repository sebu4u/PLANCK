"use client"

import { DiagnosticRoadmapCard } from "@/components/diagnostic/diagnostic-roadmap-card"
import type { DiagnosticRoadmap } from "@/lib/diagnostic/roadmap"

export function DiagnosticNextStepCard({
  className,
  fill = false,
  bare = false,
  onPresenceChange,
  roadmapReady = false,
  preloadedRoadmap = null,
}: {
  className?: string
  /** Stretch to the parent and scroll the plan without a click. */
  fill?: boolean
  /** Render the plan directly on the page, without the surrounding card. */
  bare?: boolean
  onPresenceChange?: (present: boolean) => void
  /** Parent already resolved the roadmap, including an explicit empty result. */
  roadmapReady?: boolean
  preloadedRoadmap?: DiagnosticRoadmap | null
}) {
  return (
    <DiagnosticRoadmapCard
      className={className}
      fill={fill}
      bare={bare}
      onPresenceChange={onPresenceChange}
      roadmapReady={roadmapReady}
      preloadedRoadmap={preloadedRoadmap}
    />
  )
}
