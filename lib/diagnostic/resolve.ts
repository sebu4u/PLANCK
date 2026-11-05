import type { DiagnosticTestKey, LearningGoal } from "@/lib/diagnostic/types"

export function isLearningGoal(value: unknown): value is LearningGoal {
  return value === "clasa" || value === "bac"
}

export function resolveDiagnosticTestKey(input: {
  subject: string | null | undefined
  grade: string | null | undefined
  learningGoal: string | null | undefined
}): DiagnosticTestKey | null {
  if (input.subject !== "fizica") return null
  if (input.learningGoal === "bac") return "fizica-bac"
  if (input.learningGoal !== "clasa") return null
  if (input.grade === "10" || input.grade === "11" || input.grade === "12") {
    return `fizica-clasa-${input.grade}`
  }
  return "fizica-clasa-9"
}

export function isPhysicsStudent(input: {
  subject: string | null | undefined
  userType: string | null | undefined
}): boolean {
  return input.subject === "fizica" && (input.userType == null || input.userType === "elev")
}
