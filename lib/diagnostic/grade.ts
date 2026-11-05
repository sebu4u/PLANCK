import { clampGrade, estimateGradeFromElo } from "@/lib/parent/grade-estimate"
import { isWithinTolerance } from "@/lib/practice-tests"

/** 0 corecte = 4, totul corect = 10. */
export function diagnosticGrade(correct: number, total: number): number {
  if (total <= 0) return 4
  const raw = 4 + 6 * (correct / total)
  return clampGrade(raw)
}

export function isDiagnosticValueCorrect(userValue: number, correctValue: number): boolean {
  return isWithinTolerance(userValue, correctValue)
}

export function readNumericGrade(value: unknown): number | null {
  const numeric = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN
  if (!Number.isFinite(numeric)) return null
  return clampGrade(numeric)
}

/**
 * Cât timp elevul nu a rezolvat probleme, graficul arată nota diagnosticului.
 * Estimarea din ELO ar rămâne pe la 4,2, pentru că ELO-ul de pornire stă în banda 400–950.
 */
export function resolveDashboardCurrentGrade(params: {
  elo: number | null
  problemsSolvedTotal: number
  diagnosticGrade: number | null
}): number {
  if (params.problemsSolvedTotal <= 0 && params.diagnosticGrade != null) {
    return params.diagnosticGrade
  }
  return estimateGradeFromElo(params.elo ?? 500)
}
