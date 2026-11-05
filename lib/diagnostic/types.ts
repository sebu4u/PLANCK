export const DIAGNOSTIC_TEST_KEYS = [
  "fizica-clasa-9",
  "fizica-clasa-10",
  "fizica-clasa-11",
  "fizica-clasa-12",
  "fizica-bac",
] as const

export type DiagnosticTestKey = (typeof DIAGNOSTIC_TEST_KEYS)[number]

export type LearningGoal = "clasa" | "bac"

export type DiagnosticAnswerType = "grila" | "value"

export interface DiagnosticOption {
  id: string
  label: string
}

export interface DiagnosticItem {
  id: string
  answerType: DiagnosticAnswerType
  statement: string
  options?: DiagnosticOption[]
  correctOptionId?: string
  correctValue?: number
  unit?: string
  /** Titluri exacte din catalogul de probleme. */
  catalogChapters: string[]
  /** Id-uri din programa de bac 2027, profil real. */
  bacChapterIds: string[]
}

export interface DiagnosticTest {
  key: DiagnosticTestKey
  title: string
  description: string
  mode: "catalog" | "bac"
  classYear: 9 | 10 | 11 | 12 | null
  items: DiagnosticItem[]
}

export interface DiagnosticPublicItem {
  id: string
  answerType: DiagnosticAnswerType
  statement: string
  options: DiagnosticOption[] | null
  unit: string | null
}

export type DiagnosticAnswer =
  | { type: "grila"; optionId: string }
  | { type: "value"; value: number }

export type DiagnosticAnswers = Record<string, DiagnosticAnswer>

export interface ChapterStat {
  id: string
  label: string
  correct: number
  total: number
  mastered: boolean
}

export interface StudyPlanProblem {
  id: string
  title: string
  href: string
}

/** Capitol din traseu, probleme de catalog, lecție text sau test generat. */
export type StudyPlanStepKind = "chapter" | "problems" | "text" | "check"

export interface StudyPlanStep {
  id: string
  /**
   * Lipsă la planurile vechi, care țineau lecția și problemele în același pas
   * și primeau un test după fiecare capitol.
   */
  kind: StudyPlanStepKind | null
  /** Id-ul capitolului din rezultat (pentru cât poate urca nota). */
  topicId: string
  title: string
  routeHref: string | null
  routeTitle: string | null
  lessonId: string | null
  lessonHref: string | null
  lessonTitle: string | null
  /** Itemul de lecție text, când pasul e „text” sau testul care îl așteaptă. */
  itemId: string | null
  problems: StudyPlanProblem[]
}

export interface DiagnosticAttemptRecord {
  id: string
  testKey: DiagnosticTestKey
  grade: number
  scoreCorrect: number
  scoreTotal: number
  chapterResults: ChapterStat[]
  studyPlan: StudyPlanStep[]
  submittedAt: string
}
