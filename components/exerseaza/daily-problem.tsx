import { DailyProblemCard } from "./daily-problem-card"
import { getVerifiedRequestUser } from "@/lib/supabase/server"
import { PHYSICS_FEATURED_IDS } from "@/lib/exerseaza-config"
import { MathTitle } from "./exerseaza-recommended-problems"

async function readProblem() {
  const { supabase } = await getVerifiedRequestUser()
  const date = new Date().toISOString().slice(0, 10)
  const signal = AbortSignal.timeout(4000)
  const read = () => supabase.from("daily_challenges")
    .select("problem:problems(id, title, category, difficulty)")
    .eq("active_date", date).limit(1).abortSignal(signal).maybeSingle()
  let result = await read()
  if (!result.error && !result.data) {
    await supabase.rpc("ensure_daily_challenge_for_today").abortSignal(signal)
    result = await read()
  }
  const problem = result.data?.problem
  const current = Array.isArray(problem) ? problem[0] : problem
  if (current?.id) return current

  // Use the catalog's featured problems if the daily challenge is unavailable.
  const day = Math.floor(Date.parse(date) / 86400000)
  const id = PHYSICS_FEATURED_IDS[day % PHYSICS_FEATURED_IDS.length]
  return { id, title: `Problema ${id}`, category: "Fizică", difficulty: null }
}

export async function DailyProblem() {
  const problem = await readProblem()
  return (
    <DailyProblemCard
      title={<MathTitle content={problem.title || `Problema ${problem.id}`} />}
      detail={[problem.category || "Fizică", problem.difficulty].filter(Boolean).join(" · ")}
      href={`/probleme/${encodeURIComponent(problem.id)}`}
    />
  )
}
