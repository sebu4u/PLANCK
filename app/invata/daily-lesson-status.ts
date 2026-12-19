"use server"

import { createClient } from "@/lib/supabase/server"
import { dailyLessonWindow, todayPathLesson } from "@/lib/daily-path-lesson"
import { getLearningPathActor } from "@/lib/learning-path-keys"

export async function getDailyLessonStatus() {
  const client = await createClient()
  const { data: { user } } = await client.auth.getUser()
  if (!user) return null
  const actor = await getLearningPathActor(client, user)
  if (actor.isPaid || actor.isAdmin || actor.isDev) return null
  const now = new Date()
  const lessonId = await todayPathLesson(user.id, now)
  return { lessonId, userId: user.id, resetAt: Date.parse(dailyLessonWindow(now).end) }
}
