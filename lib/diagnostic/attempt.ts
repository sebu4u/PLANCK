import type {
  ChapterStat,
  DiagnosticAttemptRecord,
  DiagnosticTestKey,
  StudyPlanProblem,
  StudyPlanStep,
  StudyPlanStepKind,
} from "@/lib/diagnostic/types"
import { DIAGNOSTIC_TEST_KEYS } from "@/lib/diagnostic/types"
import { readNumericGrade } from "@/lib/diagnostic/grade"

export function isDiagnosticTestKey(value: unknown): value is DiagnosticTestKey {
  return typeof value === "string" && (DIAGNOSTIC_TEST_KEYS as readonly string[]).includes(value)
}

export function parseDiagnosticAttempt(row: {
  id: string
  test_key: string
  grade: unknown
  score_correct: number | null
  score_total: number | null
  chapter_results: unknown
  study_plan: unknown
  submitted_at: string | null
}): DiagnosticAttemptRecord | null {
  if (!row.submitted_at || !isDiagnosticTestKey(row.test_key)) return null
  const grade = readNumericGrade(row.grade)
  if (grade == null || row.score_correct == null || row.score_total == null) return null

  return {
    id: row.id,
    testKey: row.test_key,
    grade,
    scoreCorrect: row.score_correct,
    scoreTotal: row.score_total,
    chapterResults: parseChapterResults(row.chapter_results),
    studyPlan: parseStudyPlan(row.study_plan),
    submittedAt: row.submitted_at,
  }
}

function parseChapterResults(value: unknown): ChapterStat[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return []
    const row = entry as Record<string, unknown>
    if (typeof row.id !== "string" || typeof row.label !== "string") return []
    const correct = typeof row.correct === "number" ? row.correct : 0
    const total = typeof row.total === "number" ? row.total : 0
    return [{
      id: row.id,
      label: row.label,
      correct,
      total,
      mastered: row.mastered === true || (total > 0 && correct === total),
    }]
  })
}

function parseStudyPlan(value: unknown): StudyPlanStep[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return []
    const row = entry as Record<string, unknown>
    if (typeof row.id !== "string" || typeof row.title !== "string") return []
    return [{
      id: row.id,
      kind: parseStepKind(row.kind),
      topicId: typeof row.topicId === "string" ? row.topicId : row.id,
      title: row.title,
      routeHref: typeof row.routeHref === "string" ? row.routeHref : null,
      routeTitle: typeof row.routeTitle === "string" ? row.routeTitle : null,
      lessonId: typeof row.lessonId === "string" ? row.lessonId : null,
      lessonHref: typeof row.lessonHref === "string" ? row.lessonHref : null,
      lessonTitle: typeof row.lessonTitle === "string" ? row.lessonTitle : null,
      itemId: typeof row.itemId === "string" ? row.itemId : null,
      problems: parseProblems(row.problems),
    }]
  })
}

function parseStepKind(value: unknown): StudyPlanStepKind | null {
  if (value === "chapter" || value === "problems" || value === "text" || value === "check") return value
  return null
}

function parseProblems(value: unknown): StudyPlanProblem[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return []
    const row = entry as Record<string, unknown>
    if (typeof row.id !== "string" || typeof row.href !== "string") return []
    return [{
      id: row.id,
      title: typeof row.title === "string" ? row.title : "Problemă",
      href: row.href,
    }]
  })
}
