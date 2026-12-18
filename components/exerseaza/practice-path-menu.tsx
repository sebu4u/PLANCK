"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/components/auth-provider"
import { useMobilePath } from "@/components/dashboard/free-mobile/mobile-path-context"
import { MobilePathMenu } from "@/components/dashboard/free-mobile/mobile-path-menu"
import { createClient } from "@/lib/supabase/client"
import { withChapterIllustration } from "@/lib/learning-path-images"
import { getLearningPathChapters, type LearningPathChapter } from "@/lib/supabase-learning-paths"

export function PracticePathMenu() {
  const { user, profile, isAdmin, isDev } = useAuth()
  const { mobileSelection, setMobileSelection, dashboardTitle } = useMobilePath()
  const [chapters, setChapters] = useState<LearningPathChapter[]>([])
  const userId = user?.id

  useEffect(() => {
    if (!userId) return
    const media = window.matchMedia("(max-width: 947px)")
    let cancelled = false
    async function load() {
      if (!media.matches || !userId) return
      const client = createClient()
      const [catalog, unlocks] = await Promise.all([
        getLearningPathChapters(client),
        client.from("user_learning_path_unlocks").select("chapter_id").eq("user_id", userId),
      ])
      const ids = new Set(unlocks.data?.map(row => row.chapter_id))
      if (!cancelled) setChapters(catalog.filter(c => isAdmin || isDev || ids.has(c.id)).map(withChapterIllustration))
    }
    void load()
    media.addEventListener("change", load)
    return () => {
      cancelled = true
      media.removeEventListener("change", load)
    }
  }, [userId, isAdmin, isDev])

  if (!userId) return null
  const selected = mobileSelection?.userId === userId ? mobileSelection.path.chapter.title : null
  const previous = dashboardTitle?.userId === userId ? dashboardTitle.title : null
  return (
    <MobilePathMenu
      userId={userId}
      avatar={profile?.user_icon}
      title={selected ?? previous ?? chapters[0]?.title ?? "Planul meu"}
      chapters={chapters}
      paths={[]}
      onSelect={path => setMobileSelection({ userId, path })}
    />
  )
}
