import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { logger } from "@/lib/logger"
import { getLearningPathItemHref } from "@/lib/learning-path-routes"
import { getLearningPathActor } from "@/lib/learning-path-keys"
import { createClient } from "@/lib/supabase/server"
import { getServiceRoleSupabase } from "@/lib/supabaseServiceRole"
import {
  getLearningPathChapterById,
  getLearningPathLessonItemCountsByLessonIds,
  getLearningPathLessonItems,
  getLearningPathLessonsByChapterId,
} from "@/lib/supabase-learning-paths"

export const dynamic = "force-dynamic"

const bodySchema = z.object({
  chapterId: z.string().uuid(),
  includeStart: z.boolean().optional(),
})

async function getUnlockedPathStart(chapterId: string) {
  const client = getServiceRoleSupabase()
  const chapter = await getLearningPathChapterById(chapterId, client)
  if (!chapter) {
    return { lessonCount: 0, itemCount: 0, firstItemHref: null as string | null }
  }

  const lessons = await getLearningPathLessonsByChapterId(chapter.id, client)
  const counts = await getLearningPathLessonItemCountsByLessonIds(
    lessons.map((lesson) => lesson.id),
    client,
  )
  const itemCount = Object.values(counts).reduce((sum, count) => sum + count, 0)

  let firstItemHref: string | null = null
  for (const lesson of lessons) {
    if ((counts[lesson.id] ?? 0) === 0) continue
    const items = await getLearningPathLessonItems(lesson.id, client)
    if (items.length === 0) continue
    firstItemHref = getLearningPathItemHref(chapter, lesson, 0)
    break
  }

  return { lessonCount: lessons.length, itemCount, firstItemHref }
}

function noStoreJson(data: unknown, init?: ResponseInit) {
  const headers = new Headers(init?.headers)
  headers.set("Cache-Control", "no-store")
  return NextResponse.json(data, { ...init, headers })
}

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return noStoreJson({ error: "Necesită autentificare." }, { status: 401 })
  }

  let chapterId: string
  let includeStart = false
  try {
    const json = (await req.json().catch(() => ({}))) as unknown
    const body = bodySchema.parse(json)
    chapterId = body.chapterId
    includeStart = body.includeStart === true
  } catch (error) {
    logger.warn("[learning-path/unlock] invalid request:", error)
    return noStoreJson({ error: "Date invalide." }, { status: 400 })
  }

  const actor = await getLearningPathActor(supabase, user)
  const unlimited = actor.isAdmin || actor.isDev || actor.isPaid

  const { data, error } = await getServiceRoleSupabase().rpc("unlock_learning_path_chapter", {
    p_user_id: user.id,
    p_chapter_id: chapterId,
    p_unlimited: unlimited,
  })

  if (error) {
    logger.error("[learning-path/unlock] rpc failed:", error)
    return noStoreJson({ error: "Nu am putut debloca traseul." }, { status: 500 })
  }

  const result = (data ?? {}) as { ok?: boolean; error?: string; spare_keys?: number }
  if (!result.ok) {
    if (result.error === "no_keys") {
      return noStoreJson(
        { error: "Nu ai nicio cheie liberă.", spareKeys: 0, unlimitedKeys: false },
        { status: 403 },
      )
    }
    return noStoreJson({ error: "Acest traseu nu poate fi deblocat cu o cheie." }, { status: 400 })
  }

  let start: { lessonCount: number; itemCount: number; firstItemHref: string | null } | null = null
  if (includeStart) {
    try {
      start = await getUnlockedPathStart(chapterId)
    } catch (startError) {
      logger.error("[learning-path/unlock] start payload failed:", startError)
      start = { lessonCount: 0, itemCount: 0, firstItemHref: null }
    }
  }

  return noStoreJson({
    unlocked: true,
    spareKeys: unlimited ? null : Number(result.spare_keys ?? 0),
    unlimitedKeys: unlimited,
    ...(start ?? {}),
  })
}
