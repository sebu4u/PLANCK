import { createClient } from "@/lib/supabase/server"
import { getServiceRoleSupabase } from "@/lib/supabaseServiceRole"
import { getLearningPathActor } from "@/lib/learning-path-keys"
import { bucharestLocalToIso, isoToBucharestLocalParts } from "@/lib/pregatire/dates"

async function percentile(userId: string) {
  // Only expose the aggregate for the authenticated account, including ties.
  const db = getServiceRoleSupabase()
  const { data } = await db.from("user_stats").select("elo").eq("user_id", userId).maybeSingle()
  if (data?.elo == null) return null
  const [total, peers] = await Promise.all([
    db.from("user_stats").select("user_id", { count: "exact", head: true }),
    db.from("user_stats").select("user_id", { count: "exact", head: true }).gte("elo", data.elo),
  ])
  return total.count && peers.count ? Math.ceil(100 * peers.count / total.count) : null
}

type HomeworkRow = {
  learning_path_chapter_id: string | null
  assignment_problems: { problem_id: string }[]
  submissions: { problem_id: string }[]
  learning_path_chapters: {
    learning_path_lessons: {
      learning_path_lesson_items: { user_learning_path_item_progress: { item_id: string }[] }[]
    }[]
  } | null
}

async function countCompletedHomework(supabase: Awaited<ReturnType<typeof createClient>>, userId: string, signal: AbortSignal) {
  const pageSize = 200
  let count = 0

  for (let offset = 0; !signal.aborted; offset += pageSize) {
    const { data, error } = await supabase
      .from("assignments")
      .select(`
        id, learning_path_chapter_id,
        classrooms!inner(classroom_members!inner(user_id, role)),
        assignment_problems(problem_id),
        submissions(problem_id),
        learning_path_chapters(
          learning_path_lessons(is_active, learning_path_lesson_items(id, user_learning_path_item_progress(item_id)))
        )
      `)
      .eq("classrooms.classroom_members.user_id", userId)
      .eq("classrooms.classroom_members.role", "student")
      .eq("submissions.student_id", userId)
      .eq("learning_path_chapters.learning_path_lessons.is_active", true)
      .eq("learning_path_chapters.learning_path_lessons.learning_path_lesson_items.user_learning_path_item_progress.user_id", userId)
      .eq("kind", "homework")
      .neq("status", "draft")
      .order("id")
      .range(offset, offset + pageSize - 1)
      .abortSignal(signal)
      .overrideTypes<HomeworkRow[], { merge: false }>()

    if (error || !data) return null

    for (const assignment of data) {
      if (assignment.learning_path_chapter_id) {
        const items = assignment.learning_path_chapters?.learning_path_lessons
          .flatMap((lesson) => lesson.learning_path_lesson_items) ?? []
        if (items.length && items.every((item) => item.user_learning_path_item_progress.length > 0)) count++
      } else {
        const submitted = new Set(assignment.submissions.map(({ problem_id }) => problem_id))
        const required = assignment.assignment_problems
        if (required.length && required.every(({ problem_id }) => submitted.has(problem_id))) count++
      }
    }

    if (data.length < pageSize) return count
  }

  return null
}

async function learningStats(client: Awaited<ReturnType<typeof createClient>>, userId: string, signal: AbortSignal) {
  const { date } = isoToBucharestLocalParts(new Date().toISOString())
  const start = new Date(Date.parse(date) - 29 * 86400000).toISOString().slice(0, 10)
  const since = bucharestLocalToIso(start, "00:00")
  const calendarStart = new Date(Date.parse(date) - (84 + (new Date(date).getUTCDay() + 6) % 7) * 86400000).toISOString().slice(0, 10)
  const [activity, attempts, items, questions, homework] = await Promise.all([
    client.from("daily_activity").select("time_minutes, problems_solved, activity_date, activity_level")
      .eq("user_id", userId).gte("activity_date", calendarStart).lte("activity_date", date),
    client.from("practice_test_attempts").select("score_correct, score_total")
      .eq("user_id", userId).gte("submitted_at", since),
    client.from("user_learning_path_item_progress").select("item_id", { count: "exact", head: true })
      .eq("user_id", userId).gte("completed_at", since),
    client.from("user_solved_questions").select("question_id", { count: "exact", head: true })
      .eq("user_id", userId).gte("solved_at", since),
    countCompletedHomework(client, userId, signal),
  ])
  const days = activity.data?.filter(day => day.activity_date >= start && (day.time_minutes > 0 || day.problems_solved > 0))
  const total = attempts.data?.reduce((sum, test) => sum + test.score_total, 0)
  const correct = attempts.data?.reduce((sum, test) => sum + test.score_correct, 0)
  return {
    homework,
    heatmap: activity.data?.map(({ activity_date, activity_level }) => ({ activity_date, activity_level })) ?? null,
    active: days?.length ?? null,
    minutes: days?.reduce((sum, day) => sum + (day.time_minutes || day.problems_solved * 2), 0) ?? null,
    tests: attempts.data?.length ?? null,
    accuracy: total && correct != null ? Math.round(100 * correct / total) : null,
    items: items.count,
    questions: questions.count,
  }
}

export type ProfileInsights = { top: number | null; details: Awaited<ReturnType<typeof learningStats>> | null }

export async function GET(request: Request) {
  const client = await createClient()
  const { data: { user } } = await client.auth.getUser()
  if (!user) return new Response(null, { status: 401 })
  const [top, details] = await Promise.all([
    percentile(user.id).catch(() => null),
    getLearningPathActor(client, user).then(actor => actor.isPremium ? learningStats(client, user.id, request.signal) : null),
  ])
  return Response.json({ top, details }, { headers: { "Cache-Control": "private, no-store" } })
}
