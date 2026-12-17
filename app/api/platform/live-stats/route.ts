import { NextResponse } from "next/server"
import { logger } from "@/lib/logger"
import { getServiceRoleSupabase } from "@/lib/supabaseServiceRole"

export const runtime = "nodejs"

export async function GET() {
  try {
    const db = getServiceRoleSupabase()
    // One daily_activity row per user/day. Include both sides of midnight.
    const since = new Date(Date.now() - 5 * 60_000).toISOString()
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const [activity, total, daily] = await Promise.all([
      db.from("daily_activity").select("user_id").gte("updated_at", since)
        .or("problems_solved.gt.0,time_minutes.gt.0"),
      db.from("solved_problems").select("id", { count: "exact", head: true }),
      db.from("solved_problems").select("id", { count: "exact", head: true }).gte("solved_at", today.toISOString()),
    ])
    const ids = [...new Set((activity.data ?? []).map(row => row.user_id))]
    const batches = await Promise.all(Array.from({ length: Math.ceil(ids.length / 100) }, (_, i) =>
      db.from("profiles").select("user_id", { count: "exact", head: true })
        .in("user_id", ids.slice(i * 100, i * 100 + 100)).eq("user_type", "elev")
    ))
    const activeUsers = activity.error || batches.some(b => b.error)
      ? null : batches.reduce((n, batch) => n + (batch.count ?? 0), 0)
    for (const result of [activity, total, daily, ...batches]) {
      if (result.error) logger.error("live-stats query failed", result.error)
    }
    return NextResponse.json(
      { activeUsers, problemsSolved: total.count, problemsSolvedToday: daily.count },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } },
    )
  } catch (error) {
    logger.error("live-stats route error", error)
    return NextResponse.json({ error: "Statistici indisponibile" }, { status: 500 })
  }
}
