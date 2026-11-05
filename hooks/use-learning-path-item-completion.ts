"use client"

import { useCallback } from "react"
import { supabase } from "@/lib/supabaseClient"
import { useAuth } from "@/components/auth-provider"
import { useProgressTrigger } from "@/hooks/engagement/use-progress-trigger"
import { useSubscriptionPlan } from "@/hooks/use-subscription-plan"
import { useOptionalLearningPathItemNavigation } from "@/components/invata/learning-path-item-navigation-context"
import { PLANCK_PATH_KEY_EARNED_EVENT } from "@/lib/learning-path-key-events"

export const PLANCK_STREAK_UPDATED_EVENT = "planck:streak-updated"

function notifyStreakUpdated() {
  if (typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent(PLANCK_STREAK_UPDATED_EVENT))
}

async function notifyIfPathKeyGranted(userId: string, lessonId: string) {
  const { data: lesson } = await supabase
    .from("learning_path_lessons")
    .select("chapter_id")
    .eq("id", lessonId)
    .maybeSingle()
  const chapterId = (lesson as { chapter_id?: string } | null)?.chapter_id
  if (!chapterId) return

  const { data: grant } = await supabase
    .from("user_learning_path_key_grants")
    .select("granted_at")
    .eq("user_id", userId)
    .eq("chapter_id", chapterId)
    .maybeSingle()
  const grantedAt = Date.parse((grant as { granted_at?: string } | null)?.granted_at ?? "")
  if (!Number.isFinite(grantedAt) || Date.now() - grantedAt > 20_000) return
  window.dispatchEvent(new CustomEvent(PLANCK_PATH_KEY_EARNED_EVENT))
}

interface LearningPathItemCompletionInput {
  itemId: string
  lessonId: string
  isLastItem: boolean
}

export function useLearningPathItemCompletion({
  itemId,
  lessonId,
  isLastItem,
}: LearningPathItemCompletionInput) {
  const { user } = useAuth()
  const { isFree } = useSubscriptionPlan()
  const pushProgress = useProgressTrigger()
  const itemNavigation = useOptionalLearningPathItemNavigation()

  return useCallback(async () => {
    if (!itemId) return

    const recordSessionCompletion = (isNew: boolean) => {
      if (!isNew) return
      itemNavigation?.recordSessionItemCompletion?.(itemId)
    }

    if (!user?.id) {
      if (!lessonId) return
      const alreadyDone = Boolean(itemNavigation?.wasCompletedAtSessionStart?.(itemId))
      const response = await fetch("/api/learning-path/guest-item-progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, itemId }),
        credentials: "same-origin",
      })
      if (!response.ok) {
        console.error("guest learning path item progress:", await response.text().catch(() => ""))
      }
      recordSessionCompletion(!alreadyDone)
      pushProgress(undefined, itemId)
      return
    }

    const { data: existingProgress } = await supabase
      .from("user_learning_path_item_progress")
      .select("item_id")
      .eq("user_id", user.id)
      .eq("item_id", itemId)
      .maybeSingle()

    const isFirstCompletion = !existingProgress
    const completedAt = new Date().toISOString()
    const { error: itemError } = await supabase
      .from("user_learning_path_item_progress")
      .upsert(
        {
          user_id: user.id,
          item_id: itemId,
          completed_at: completedAt,
        },
        { onConflict: "user_id,item_id" }
      )

    if (itemError) {
      console.error("learning path item progress upsert:", itemError)
      return
    }

    recordSessionCompletion(isFirstCompletion)

    if (isFirstCompletion) {
      const { error: streakError } = await supabase.rpc("record_user_streak_activity", {
        user_uuid: user.id,
      })
      if (streakError) {
        console.warn("learning path streak activity:", streakError.message || streakError)
      } else {
        notifyStreakUpdated()
      }

      // Interactive + test XP is awarded inside SQL RPCs; award lesson/other items here.
      const { data: itemRow } = await supabase
        .from("learning_path_lesson_items")
        .select("item_type")
        .eq("id", itemId)
        .maybeSingle()

      const itemType = (itemRow as { item_type?: string } | null)?.item_type
      const interactiveTypes = new Set(["grila", "problem", "poll", "fill_slot", "test"])
      if (itemType && !interactiveTypes.has(itemType)) {
        void import("@/lib/planckpass/award-client").then(({ awardPlanckPassXpForLpItem }) =>
          awardPlanckPassXpForLpItem(itemId),
        )
      }

      if (isFree && lessonId) {
        void notifyIfPathKeyGranted(user.id, lessonId).catch((error) => {
          console.warn("learning path key grant:", error)
        })
      }
    }

    const { count } = await supabase
      .from("user_learning_path_item_progress")
      .select("item_id", { count: "exact", head: true })
      .eq("user_id", user.id)

    pushProgress(count ?? undefined, itemId)

    if (!isLastItem || !lessonId) return

    const { error: lessonError } = await supabase
      .from("user_learning_path_lesson_progress")
      .upsert(
        {
          user_id: user.id,
          lesson_id: lessonId,
          completed_at: completedAt,
        },
        { onConflict: "user_id,lesson_id" }
      )

    if (lessonError) {
      console.error("learning path lesson progress upsert:", lessonError)
    }
  }, [isFree, isLastItem, itemId, itemNavigation, lessonId, pushProgress, user?.id])
}
