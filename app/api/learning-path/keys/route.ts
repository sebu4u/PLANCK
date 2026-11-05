import { NextResponse } from "next/server"
import { logger } from "@/lib/logger"
import { getFirstPathChoices, getLearningPathKeySnapshot } from "@/lib/learning-path-keys"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

function noStoreJson(data: unknown, init?: ResponseInit) {
  const headers = new Headers(init?.headers)
  headers.set("Cache-Control", "no-store")
  return NextResponse.json(data, { ...init, headers })
}

export async function GET() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return noStoreJson({ error: "Necesită autentificare." }, { status: 401 })
  }

  try {
    const snapshot = await getLearningPathKeySnapshot(supabase, user)
    const paths = snapshot.needsFirstPathPick ? await getFirstPathChoices(supabase) : []

    return noStoreJson({
      needsFirstPathPick: snapshot.needsFirstPathPick && paths.length > 0,
      spareKeys: snapshot.spareKeys,
      unlimitedKeys: snapshot.unlimitedKeys,
      unlockedChapterIds: snapshot.unlockedChapterIds,
      paths,
    })
  } catch (error) {
    logger.error("[learning-path/keys] load failed:", error)
    return noStoreJson({ error: "Nu am putut încărca cheile." }, { status: 500 })
  }
}
