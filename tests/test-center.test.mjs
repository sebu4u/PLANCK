import assert from "node:assert/strict"
import { test } from "node:test"
import { questionPool, sampleQuestions } from "@/lib/custom-test"
import { MOBILE_BOTTOM_NAV_ITEMS } from "@/lib/mobile-app-nav"
import { physicsChapters } from "@/lib/physics-text/catalog"
import { content } from "@/lib/physics-text/content"

test("Only Teste is active throughout the test center", () => {
  for (const path of ["/teste", "/teste/catalog", "/teste/123/attempt/456"]) {
    assert.deepEqual(MOBILE_BOTTOM_NAV_ITEMS.filter(i => i.isActive(path)).map(i => i.href), ["/teste"])
  }
})
test("Progress pool excludes unfinished lessons", () => {
  const [[a], [b]] = physicsChapters[0].lessons
  const pool = questionPool("", { completed: [a], answers: [{ lesson_slug: b }] })
  assert.deepEqual([...new Set(pool.map(q => q.id))], [a])
  assert.equal(sampleQuestions(pool, 10).length, 3)
  assert.equal(questionPool("", { completed: [], answers: [] }).length, 0)
})
test("Chapter filters and random draws retain valid, distinct questions", () => {
  for (const chapter of physicsChapters) {
    const pool = questionPool(chapter.id)
    assert.equal(pool.length, chapter.lessons.length * 3)
    const draw = sampleQuestions(pool, 5)
    assert.equal(new Set(draw.map(q => content[q.id].questions[q.index].prompt)).size, Math.min(5, pool.length))
    assert.ok(draw.every(q => chapter.lessons.some(([id]) => q.id === id)))
  }
})

import { drawProgressTest, pathComplete, progressBank, testGrade } from "@/lib/progress-test"

test("Two completed lessons unlock the test across either or both sources", () => {
  const [[a], [b]] = physicsChapters[0].lessons
  const path = { id: "p", title: "Calorimetrie", learning_path_lesson_items: [
    { id: "1", quiz_questions: { statement: "Temperatură?", answers: { A: "J", C: "K" }, correct_answer: "C" } },
    { id: "2", quiz_questions: null },
  ] }
  assert.equal(pathComplete(path, new Set(), new Set(["1"])), false)
  assert.equal(pathComplete(path, new Set(), new Set(["1", "2"])), true)
  assert.equal(pathComplete(path, new Set(["p"]), new Set()), true)
  const empty = { completed: [], answers: [] }
  const one = { completed: [a], answers: [] }
  assert.equal(drawProgressTest(progressBank(one, [])).length, 0)
  assert.equal(drawProgressTest(progressBank(empty, [path])).length, 0)
  const mixed = drawProgressTest(progressBank(one, [path]))
  assert.equal(mixed.length, 4)
  assert.equal(mixed.find(q => q.title === path.title).answer, 1)
  const second = { ...path, id: "p2", slug: b, learning_path_lesson_items: [] }
  assert.equal(drawProgressTest(progressBank(empty, [path, second])).length, 4)
  const texts = { ...one, answers: [0,1,2].map(question => ({ lesson_slug: b, question })) }
  assert.equal(drawProgressTest(progressBank(texts, [])).length, 6)
})

test("Grade includes one point and scales with the actual test length", () => {
  assert.equal(testGrade(0, 6), "1,00")
  assert.equal(testGrade(5, 6), "8,50")
  assert.equal(testGrade(10, 10), "10,00")
})
