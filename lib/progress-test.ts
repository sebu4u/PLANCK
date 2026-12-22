import { textLessons } from "@/lib/physics-text/catalog"
import { content } from "@/lib/physics-text/content"
import type { Progress } from "@/lib/physics-text/progress"
import { questionPool, sampleQuestions } from "@/lib/custom-test"
import { getActiveAnswerEntries, getCorrectAnswerKeys } from "@/lib/quiz-question-utils"
import { slugify } from "@/lib/slug"
import type { QuizQuestion } from "@/lib/types/quiz-questions"

type Quiz = Pick<QuizQuestion, "statement" | "answers" | "correct_answer" | "correct_answers" | "image_url" | "description" | "materie">
export type PathLesson = {
  id: string
  title: string
  slug: string | null
  cursuri_lesson_slug: string | null
  quiz_questions: Quiz | null
  learning_path_lesson_items: { id: string; cursuri_lesson_slug: string | null; quiz_questions: Quiz | null }[]
}
export type TestItem = {
  title: string
  prompt: string
  options: string[]
  answer: number
  explanation?: string
  image?: string | null
  description?: string | null
}

export function textItems(pool: ReturnType<typeof questionPool>): TestItem[] {
  return pool.map(({ title, id, index }) => ({ title, ...content[id].questions[index] }))
}

export function pathComplete(lesson: PathLesson, lessons: Set<string>, items: Set<string>) {
  const active = lesson.learning_path_lesson_items
  return lessons.has(lesson.id) || (active.length > 0 && active.every(item => items.has(item.id)))
}

function pathItems(lesson: PathLesson): TestItem[] {
  const bank: TestItem[] = []
  for (const q of [lesson.quiz_questions, ...lesson.learning_path_lesson_items.map(i => i.quiz_questions)]) {
    if (!q?.statement || !q.answers || q.materie === "biologie") continue
    const entries = getActiveAnswerEntries(q.answers)
    const keys = getCorrectAnswerKeys(q)
    const answer = entries.findIndex(([key]) => key === keys[0])
    if (keys.length !== 1 || answer < 0 || entries.length < 2) continue
    bank.push({ title: lesson.title, prompt: q.statement, answer, image: q.image_url,
      description: q.description, options: entries.map(([, value]) => value) })
  }
  if (bank.length) return bank
  const aliases = [lesson.cursuri_lesson_slug, lesson.slug, slugify(lesson.title),
    ...lesson.learning_path_lesson_items.map(item => item.cursuri_lesson_slug)].filter(Boolean)
  const match = textLessons.find(([id, title, image]) =>
    aliases.includes(id) || aliases.includes(slugify(title)) || aliases.includes(image.slice(image.lastIndexOf("/") + 1)))
  return match ? content[match[0]].questions.map(q => ({ title: lesson.title, ...q })) : []
}

export function progressBank(progress: Progress, paths: PathLesson[]) {
  const groups = new Map<string, TestItem[]>()
  for (const q of textItems(questionPool("", progress))) {
    const group = groups.get(q.title) ?? []
    group.push(q)
    groups.set(q.title, group)
  }
  for (const lesson of paths) groups.set("path:" + lesson.id, pathItems(lesson))
  return { completed: groups.size, groups: [...groups.values()].filter(g => g.length) }
}

// Take one question per lesson before drawing a second from the same lesson.
export function drawProgressTest(bank: ReturnType<typeof progressBank>) {
  if (bank.completed < 2) return []
  const groups = sampleQuestions(bank.groups, bank.groups.length).map(g => sampleQuestions(g, g.length))
  const result = new Map<string, TestItem>()
  while (groups.some(g => g.length) && result.size < 10) {
    for (const group of groups) {
      const q = group.pop()
      if (q && !result.has(q.prompt.trim())) result.set(q.prompt.trim(), q)
      if (result.size === 10) break
    }
  }
  return [...result.values()]
}

export function testGrade(score: number, total: number) {
  return (1 + 9 * score / total).toFixed(2).replace(".", ",")
}
