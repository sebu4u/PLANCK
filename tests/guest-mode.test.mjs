import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import ts from "typescript"
import { isGuestDemo } from "../lib/guest-demo.ts"
import { mergeAnswers } from "../lib/physics-text/progress.ts"

test("Only the first active lesson of a public official path can be a guest demo", async () => {
  const guest = { mode: "browse", userId: null, needsAuth: true }
  const chapter = { is_active: true }
  const first = async () => "first"
  assert.equal(await isGuestDemo(guest, chapter, "first", first), true)
  assert.equal(await isGuestDemo(guest, chapter, "second", first), false)
  assert.equal(await isGuestDemo(guest, chapter, "first", async () => undefined), false)
  for (const patch of [{ is_hidden: true }, { generated_by_user_id: "other" }, { is_personalized: true }, { is_active: false }])
    assert.equal(await isGuestDemo(guest, { ...chapter, ...patch }, "first", first), false)
  for (const patch of [{ mode: "locked" }, { mode: "full" }, { userId: "free" }, { userId: "premium" }])
    assert.equal(await isGuestDemo({ ...guest, ...patch }, chapter, "first", first), false)
})

function browser() {
  const storage = new Map(), events = [], writes = [], existing = new Set(["old"])
  const localStorage = { getItem: k => storage.get(k), setItem: (k,v) => storage.set(k,v), removeItem: k => storage.delete(k) }
  const supabase = {
    from(table) {
      return {
        select() { return this }, eq() { return this },
        in() { return { data: [...existing].map(problem_id => ({ problem_id })) } },
        insert(rows) { writes.push({ table, rows }); rows.forEach(row => existing.add(row.problem_id)); return {} },
        upsert(rows, options) {
          if (table === supabase.fail) return { error: Error("offline") }
          assert.equal(options.ignoreDuplicates, true)
          writes.push({ table, rows })
          return {}
        },
      }
    },
    auth: {
      getSession: () => ({ data: { session: { user: { id: "student" } } } }),
      updateUser: ({ data }) => { writes.push({ table: "test", data }); return {} },
    },
  }
  const modules = {
    "@/lib/physics-text/progress": { mergeAnswers },
    "@/lib/posthog-client": { capturePosthogEvent: name => events.push(name) },
    "@/lib/supabaseClient": { supabase },
  }
  const code = ts.transpileModule(readFileSync(new URL("../lib/guest-mode.ts", import.meta.url), "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const guest = {}
  new Function("exports","require","window","localStorage","location","fetch",code)(
    guest, key => modules[key], new EventTarget(), localStorage, { pathname: "/probleme/P1" }, async () => ({ ok: true }))
  return { guest, storage, supabase, writes, events }
}

test("Guest activity is contextual and duplicate completions count once", () => {
  const { guest, events } = browser()
  for (const path of ["/invata", "/invata/cursuri/fizica/viteza-medie", "/exerseaza", "/teste", "/grile", "/probleme/P1", "/simulari-bac"])
    assert.equal(guest.guestRoute(path), true)
  for (const path of ["/dashboard", "/profil", "/register", "/login", "//example.org", "/invata-fals"])
    assert.equal(guest.guestRoute(path), false)
  guest.remember("problems", "P1")
  guest.remember("problems", "P1")
  assert.deepEqual(guest.activity().problems, ["P1"])
  assert.deepEqual(events, ["guest_problem_completed"])
  guest.remember("items", "one", "/invata/chapter/lesson/2?from=lesson")
  assert.equal(guest.activity().last, "/invata/chapter/lesson/2?from=lesson")
})

test("Failed imports stay bound to the first account and retries skip already solved problems", async () => {
  const { guest, supabase, storage, events, writes } = browser()
  storage.set("physics-text:v1:guest", JSON.stringify({ answers: [{ lesson_slug: "viteza-medie", question: 1,
    choice: 2, correct: false, answered_at: "2026-12-24T00:00:00Z", user_id: "untrusted" }] }))
  guest.remember("problems", "old")
  guest.remember("problems", "P1")
  guest.remember("questions", "Q1")
  guest.remember("items", "I1")
  guest.remember("lessons", "L1")
  guest.rememberTest(4, 5)
  supabase.fail = "user_learning_path_item_progress"
  await assert.rejects(guest.migrateGuest("student"), /offline/)
  assert.equal(guest.activity().owner, "student")
  assert.equal(guest.guestAnswers().length, 1)
  const before = writes.length
  await guest.migrateGuest("other")
  assert.equal(writes.length, before)
  supabase.fail = null
  await guest.migrateGuest("student")
  await guest.migrateGuest("student")
  assert.equal(storage.size, 0)
  assert.deepEqual(writes.filter(w => w.table === "solved_problems").flatMap(w => w.rows.map(r => r.problem_id)), ["P1"])
  assert.ok(writes.flatMap(w => w.rows ?? []).every(row => row.user_id === "student"))
  assert.deepEqual(writes.find(w => w.table === "test").data.guest_last_test, { score: 4, total: 5 })
  assert.equal(events.filter(e => e === "guest_progress_migrated").length, 1)
})
