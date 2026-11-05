import { diagnosticGrade, isDiagnosticValueCorrect } from "@/lib/diagnostic/grade"
import {
  BAC_CHAPTERS,
  bacChapterById,
  catalogChaptersForYear,
} from "@/lib/diagnostic/physics/syllabus"
import type { FizicaRouteSlug } from "@/lib/supabase-fizica-learning-map"
import type {
  ChapterStat,
  DiagnosticAnswer,
  DiagnosticAnswers,
  DiagnosticTest,
} from "@/lib/diagnostic/types"

export interface PlanChapterSeed {
  id: string
  title: string
  catalogCategories: string[]
  routeSlug: FizicaRouteSlug | null
}

export interface DiagnosticScore {
  correct: number
  total: number
  grade: number
  chapterResults: ChapterStat[]
  weakChapters: PlanChapterSeed[]
}

export function scoreDiagnostic(test: DiagnosticTest, answers: DiagnosticAnswers): DiagnosticScore {
  const buckets = new Map<string, { label: string; correct: number; total: number }>()
  let correctCount = 0

  for (const item of test.items) {
    const correct = isItemCorrect(item, answers[item.id])
    if (correct) correctCount += 1

    if (test.mode === "bac") {
      for (const bacId of item.bacChapterIds) {
        const chapter = bacChapterById(bacId)
        bump(buckets, bacId, chapter?.title ?? bacId, correct)
      }
    } else {
      for (const title of item.catalogChapters) {
        bump(buckets, title, title, correct)
      }
    }
  }

  const chapterResults = orderStats(test, buckets)

  return {
    correct: correctCount,
    total: test.items.length,
    grade: diagnosticGrade(correctCount, test.items.length),
    chapterResults,
    weakChapters: studyPlanSeeds(test, chapterResults),
  }
}

function isItemCorrect(
  item: DiagnosticTest["items"][number],
  answer: DiagnosticAnswer | undefined,
): boolean {
  if (!answer) return false
  if (item.answerType === "grila") {
    return answer.type === "grila" && answer.optionId === item.correctOptionId
  }
  return (
    answer.type === "value" &&
    typeof item.correctValue === "number" &&
    isDiagnosticValueCorrect(answer.value, item.correctValue)
  )
}

function bump(
  buckets: Map<string, { label: string; correct: number; total: number }>,
  id: string,
  label: string,
  correct: boolean,
) {
  const row = buckets.get(id) ?? { label, correct: 0, total: 0 }
  row.total += 1
  if (correct) row.correct += 1
  buckets.set(id, row)
}

function orderStats(
  test: DiagnosticTest,
  buckets: Map<string, { label: string; correct: number; total: number }>,
): ChapterStat[] {
  const preferredOrder =
    test.mode === "bac"
      ? BAC_CHAPTERS.map((chapter) => chapter.id)
      : catalogChaptersForYear(test.classYear ?? 9).map((chapter) => chapter.title)

  const orderedIds = [
    ...preferredOrder.filter((id) => buckets.has(id)),
    ...[...buckets.keys()].filter((id) => !preferredOrder.includes(id)),
  ]

  return orderedIds.map((id) => {
    const row = buckets.get(id)!
    return {
      id,
      label: row.label,
      correct: row.correct,
      total: row.total,
      mastered: row.correct === row.total,
    }
  })
}

export function studyPlanSeeds(test: DiagnosticTest, chapterResults: ChapterStat[]): PlanChapterSeed[] {
  const weakIds = new Set(chapterResults.filter((chapter) => !chapter.mastered).map((chapter) => chapter.id))
  return weakSeeds(test, weakIds)
}

function weakSeeds(test: DiagnosticTest, weakIds: Set<string>): PlanChapterSeed[] {
  if (test.mode === "bac") {
    return BAC_CHAPTERS.filter((chapter) => weakIds.has(chapter.id)).map((chapter) => ({
      id: chapter.id,
      title: chapter.title,
      catalogCategories: chapter.catalogCategories,
      routeSlug: chapter.routeSlug,
    }))
  }

  return catalogChaptersForYear(test.classYear ?? 9)
    .filter((chapter) => weakIds.has(chapter.title))
    .map((chapter) => ({
      id: chapter.title,
      title: chapter.title,
      catalogCategories: [chapter.title],
      routeSlug: chapter.routeSlug,
    }))
}
