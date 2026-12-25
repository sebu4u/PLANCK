"use client"

import { supabase } from "@/lib/supabaseClient"
import { capturePosthogEvent } from "@/lib/posthog-client"
import { mergeAnswers } from "@/lib/physics-text/progress"

export const guestRoute = (path: string) => /^\/(invata|exerseaza|teste|probleme|grile|simulari-bac|cursuri|fizica|lectii)(\/|$)/.test(path)
export const guestChange = "planck:guest-change"
const storeKey = "planck:guest:v1"
const textKey = "physics-text:v1:guest"
export type Reason = "account" | "path" | "lesson" | "problem" | "test" | "cards" | "quiz" | "video"
export function promptGuest(reason: Reason, login = false) {
  window.dispatchEvent(new CustomEvent("planck:guest-auth", { detail: { reason, login } }))
}

type Activity = {
  problems: string[]
  questions: string[]
  items: string[]
  lessons: string[]
  demos: string[]
  test?: { score: number; total: number }
  last?: string
  owner?: string
}
function read(key: string) {
  try { return JSON.parse(localStorage.getItem(key) || "null") } catch { return null }
}
export function activity(): Activity {
  const data = read(storeKey)
  const ids = (v: unknown) => Array.isArray(v) ? v.filter(x => typeof x === "string" && x.length > 0 && x.length <= 160) : []
  const test = data?.test
  const valid = Number.isInteger(test?.score) && Number.isInteger(test?.total) && test.total > 0 &&
    test.score >= 0 && test.score <= test.total
  return { problems: ids(data?.problems), questions: ids(data?.questions), items: ids(data?.items),
    demos: ids(data?.demos), lessons: ids(data?.lessons), test: valid ? { score: test.score, total: test.total } : undefined,
    last: typeof data?.last === "string" ? data.last : undefined, owner: data?.owner }
}
function write(data: Activity) {
  try {
    localStorage.setItem(storeKey, JSON.stringify(data))
    window.dispatchEvent(new Event(guestChange))
    return true
  } catch { return false }
}
export function rememberText() {
  const data = activity()
  if (!data.owner) write({ ...data, last: location.pathname + "#test" })
}

export function remember(field: "problems" | "questions" | "items" | "lessons" | "demos", id: string, resume = location.pathname) {
  const data = activity()
  if (data.owner) return
  const fresh = !data[field].includes(id)
  if (fresh) data[field].push(id)
  data.last = resume
  write(data)
  if (fresh && (field === "problems" || field === "questions"))
    capturePosthogEvent("guest_problem_completed", { format: field })
}
export function rememberTest(score: number, total: number) {
  const data = activity()
  if (data.owner) return
  write({ ...data, test: { score, total }, last: "/teste" })
  capturePosthogEvent("guest_test_completed", { score, total })
}
export function guestAnswers() {
  const rows = read(textKey)?.answers
  return Array.isArray(rows) ? mergeAnswers(rows.filter(Boolean)) : []
}

// A pending popup belongs only to this tab. The normal registration flow never sets it.
export let quickAuth = false
export function setQuickAuth(value: boolean) { quickAuth = value }

export async function migrateGuest(userId: string) {
  const data = activity()
  if (data.owner && data.owner !== userId) return
  const answers = guestAnswers()
  if (!answers.length && !data.items.length && !data.test && !data.questions.length && !data.problems.length && !data.lessons.length) return
  if (!write({ ...data, owner: userId })) throw Error("storage")
  // Only insert missing rows. A retry or an old guest session cannot replace account progress.
  async function insert(table: string, field: string, values: string[]) {
    for (let offset = 0; offset < values.length; offset += 100) {
      const rows = values.slice(offset, offset + 100).map(id => ({ user_id: userId, [field]: id }))
      const { error } = await supabase.from(table).upsert(rows,
        { onConflict: "user_id," + field, ignoreDuplicates: true })
      if (error) throw error
    }
  }
  if (answers.length) {
    const { error } = await supabase.from("physics_text_answers").upsert(
      answers.map(({ lesson_slug, question, choice, correct, answered_at }) =>
        ({ user_id: userId, lesson_slug, question, choice, correct, answered_at })),
      { onConflict: "user_id,lesson_slug,question", ignoreDuplicates: true })
    if (error) throw error
  }
  await insert("user_lesson_progress", "lesson_id", data.lessons)
  // solved_problems has no composite unique index and inserts trigger ELO rewards.
  const problems = [...new Set(data.problems)]
  for (let offset = 0; offset < problems.length; offset += 50) {
    const batch = problems.slice(offset, offset + 50)
    const solved = await supabase.from("solved_problems").select("problem_id").eq("user_id", userId).in("problem_id", batch)
    if (solved.error) throw solved.error
    const existing = new Set(solved.data.map(row => String(row.problem_id)))
    const missing = batch.filter(id => !existing.has(id))
    if (missing.length) {
      const { error } = await supabase.from("solved_problems").insert(missing.map(problem_id => ({
        user_id: userId, problem_id, solved_at: new Date().toISOString(),
      })))
      if (error) throw error
    }
  }
  await insert("user_solved_questions", "question_id", data.questions)
  await insert("user_learning_path_item_progress", "item_id", data.items)
  if (data.test) {
    const session = await supabase.auth.getSession()
    if (session.data.session?.user.id !== userId) throw Error("Session changed")
    const { error } = await supabase.auth.updateUser({ data: { guest_last_test: data.test } })
    if (error) throw error
  }
  if (data.items.length) {
    const response = await fetch("/api/learning-path/guest-item-progress", { method: "DELETE", headers: { "X-Planck-Guest": "migrated" } })
    if (!response.ok) throw Error("cookie")
  }
  localStorage.removeItem(textKey)
  localStorage.removeItem(storeKey)
  window.dispatchEvent(new Event("planck:guest-migrated"))
  capturePosthogEvent("guest_progress_migrated", { answers: answers.length, problems: data.problems.length, items: data.items.length })
}
