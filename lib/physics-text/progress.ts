import { textLessons, type LessonId } from "@/lib/physics-text/catalog"

export type Answer = {
  lesson_slug: LessonId
  question: number
  choice: number
  correct: boolean
  answered_at: string
}
export type Progress = { answers: Answer[]; completed: string[] }

export function mergeAnswers(...groups: Answer[][]) {
  const latest = new Map<string, Answer>()
  for (const row of groups.flat()) {
    if (!textLessons.some(([id]) => id === row.lesson_slug) ||
      ![0, 1, 2].includes(row.question) || ![0, 1, 2, 3].includes(row.choice)) continue
    const key = row.lesson_slug + ":" + row.question
    const prev = latest.get(key)
    if (!prev || Date.parse(row.answered_at) >= Date.parse(prev.answered_at)) latest.set(key, row)
  }
  return [...latest.values()].sort((a, b) => Date.parse(b.answered_at) - Date.parse(a.answered_at))
}

export function finished(progress: Progress, id: LessonId) {
  return progress.completed.includes(id) || progress.answers.filter(a => a.lesson_slug === id).length === 3
}
