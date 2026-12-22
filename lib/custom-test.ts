import { physicsChapters, textLessons, type LessonId } from "@/lib/physics-text/catalog"
import { finished, type Progress } from "@/lib/physics-text/progress"

export function questionPool(chapter: string, studied?: Progress) {
  const section = physicsChapters.find(c => c.id === chapter)
  const lessons = section ? section.lessons : textLessons
  return lessons.flatMap(([id, title]) => {
    if (studied && !finished(studied, id) && !studied.answers.some(a => a.lesson_slug === id)) return []
    return [0, 1, 2].map(index => ({ id: id as LessonId, title, index }))
  })
}

export function sampleQuestions(pool: ReturnType<typeof questionPool>, count: number) {
  const copy = [...pool]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy.slice(0, count)
}
