// node --import ./.agents/skills/planck-personalized-courses/scripts/register.mjs --test tests/physics-text.test.mjs
import assert from "node:assert/strict"
import { test } from "node:test"
import { existsSync } from "node:fs"
import katex from "katex"
import { chapterFor, textLessons, artwork, physicsChapters } from "@/lib/physics-text/catalog"
import { content } from "@/lib/physics-text/content"
import { mergeAnswers, finished } from "@/lib/physics-text/progress"

test("each physics lesson resolves to one chapter, a real illustration and a renderable formula", () => {
  const ids = textLessons.map(([id]) => id)
  assert.equal(physicsChapters.length, 8)
  assert.equal(new Set(ids).size, ids.length)
  assert.deepEqual(Object.keys(content).sort(), ids.sort())
  assert.equal(new Set(physicsChapters.map(c => c.image)).size, physicsChapters.length)
  for (const chapter of physicsChapters) {
    assert.equal(chapter.image, chapter.id === "energie"
      ? artwork("dinamica/energia-si-teoreme-de-variatie")
      : "/images/lessons/chapters/" + chapter.id + ".webp")
    assert.ok(existsSync("public" + chapter.image), chapter.image)
    for (const [id, , image] of chapter.lessons) {
      assert.equal(chapterFor(id), chapter)
      assert.ok(existsSync("public" + artwork(image)), image)
      for (const formula of content[id].rule.split("\\qquad")) {
        katex.renderToString("\\displaystyle " + formula, { throwOnError: true })
      }
    }
  }
})

test("three original questions per lesson with distinct options, valid keys and feedback", () => {
  const prompts = new Set()
  for (const lesson of Object.values(content)) {
    assert.equal(lesson.questions.length, 3)
    for (const q of lesson.questions) {
      assert.ok(!prompts.has(q.prompt), q.prompt)
      prompts.add(q.prompt)
      assert.equal(new Set(q.options).size, 4)
      assert.ok(q.options[q.answer]?.trim())
      assert.ok(q.explanation.trim())
    }
  }
})

test("incorrect answers enter review immediately, a retry replaces only that question", () => {
  const [id] = textLessons[0]
  const row = { lesson_slug: id, question: 0, choice: 0, correct: false, answered_at: "2026-12-01T10:00:00Z" }
  const attempt = { completed: [], answers: mergeAnswers([row, row]) }
  assert.equal(attempt.answers.length, 1)
  assert.equal(finished(attempt, id), false)
  const complete = mergeAnswers(attempt.answers, [{ ...row, question: 1 }, { ...row, question: 2, correct: true }])
  assert.equal(finished({ ...attempt, answers: complete }, id), true)
  const retry = { ...row, choice: 1, correct: true, answered_at: "2026-12-01T11:00:00Z" }
  for (const answers of [mergeAnswers([retry], complete), mergeAnswers(complete, [retry])]) {
    assert.equal(answers.length, 3)
    assert.deepEqual(answers.filter(a => !a.correct).map(a => a.question), [1])
  }
  assert.equal(finished({ completed: [id], answers: [] }, id), true)
  assert.equal(finished({ completed: [], answers: complete }, textLessons[1][0]), false)
})
