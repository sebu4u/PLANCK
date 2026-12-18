// node --import ./.agents/skills/planck-personalized-courses/scripts/register.mjs --test tests/daily-path-lesson.test.mjs
import assert from "node:assert/strict"
import { test } from "node:test"
import { registerHooks } from "node:module"

registerHooks({ resolve(s, context, next) {
  return next(s === "next/headers" ? "next/headers.js" : s, context)
} })
const { todayPathLesson } = await import("../lib/daily-path-lesson.ts")
const { getLearningPathAccessForUser } = await import("../lib/learning-path-access.ts")
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.invalid"
process.env.SUPABASE_SERVICE_ROLE_KEY = "test-key"

function progress(t, rows) {
  return t.mock.method(globalThis, "fetch", async input => {
    const url = new URL(input)
    assert.equal(url.searchParams.get("user_id"), "eq.student")
    return Response.json(rows.map(([lesson_id, slug]) => ({
      lesson_id, learning_path_lessons: { learning_path_chapters: { slug } },
    })))
  })
}

test("Romanian day boundaries include the 23 and 25 hour days", async t => {
  const fetch = progress(t, [])
  for (const [date, start, end] of [
    ["2026-03-29", "2026-03-28T22:00", "2026-03-29T21:00"],
    ["2026-10-25", "2026-10-24T21:00", "2026-10-25T22:00"],
    ["2026-12-18T22:00:00Z", "2026-12-18T22:00", "2026-12-19T22:00"],
  ]) {
    assert.equal(await todayPathLesson("student", new Date(date)), null)
    const url = new URL(fetch.mock.calls.at(-1).arguments[0])
    assert.deepEqual(url.searchParams.getAll("completed_at"), ["gte." + start + ":00.000Z", "lt." + end + ":00.000Z"])
  }
})

function access(profile, id, slug = "circuite") {
  const db = { from(table) {
    return {
      select() { return this }, eq() { return this },
      maybeSingle() { return { data: table === "profiles" ? profile : { chapter_id: "path" } } },
    }
  } }
  return getLearningPathAccessForUser(db, { id: "student" }, { id: "path", slug }, id)
}

test("Free can review today's lesson, but another path is blocked", async t => {
  progress(t, [["demo", "onboarding-personalizat"], ["first", "optica"]])
  assert.equal((await access({}, "first", "optica")).dailyLimit, "used")
  assert.equal((await access({}, "second")).dailyLimit, "blocked")
  assert.equal((await access({}, "demo", "onboarding-personalizat")).dailyLimit, undefined)
})

test("Onboarding alone does not consume today's lesson", async t => {
  progress(t, [["demo", "onboarding-personalizat"]])
  assert.equal((await access({ plan: "free" }, "first")).dailyLimit, "available")
})

test("Paid and staff accounts skip the daily query", async t => {
  const fetch = progress(t, [["first", "optica"]])
  for (const profile of [{ plan: "premium" }, { plan: "plus" }, { plus_months_remaining: 1 }, { is_admin: true }, { is_dev: true }]) {
    const result = await access(profile, "second")
    assert.equal(result.mode, "full")
    assert.equal(result.dailyLimit, undefined)
  }
  assert.equal(fetch.mock.callCount(), 0)
})
