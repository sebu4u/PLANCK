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
test("Progress pool includes started and completed lessons only", () => {
  const [[a], [b]] = physicsChapters[0].lessons
  const pool = questionPool("", { completed: [a], answers: [{ lesson_slug: b }] })
  assert.deepEqual([...new Set(pool.map(q => q.id))], [a, b])
  assert.equal(sampleQuestions(pool, 10).length, 6)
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
