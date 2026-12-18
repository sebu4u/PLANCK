"use server"

import { createClient } from "@/lib/supabase/server"
import { todayPathLesson } from "@/lib/daily-path-lesson"
import { getLearningPathActor } from "@/lib/learning-path-keys"

// A partial exit also opens the ELO recap. Only show the offer after a saved finish.
export async function confirmedDailyLesson(lessonId: string): Promise<boolean> {
  const client = await createClient()
  const { data: { user } } = await client.auth.getUser()
  if (!user) return false
  const actor = await getLearningPathActor(client, user)
  if (actor.isPaid || actor.isAdmin || actor.isDev) return false
  return (await todayPathLesson(user.id)) === lessonId
}
